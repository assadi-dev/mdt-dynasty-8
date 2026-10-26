import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNull,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { transactionTypes } from "@/db/schemas"

import type { ListTransactionTypesQuery } from "../dto/schema"
import type { ITransactionTypesReadRepository } from "../entities/repository"

// Les types supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(transactionTypes.deletedAt)

const SORT_COLUMNS = {
  name: transactionTypes.name,
  value: transactionTypes.value,
  createdAt: transactionTypes.createdAt,
  updatedAt: transactionTypes.updatedAt,
} satisfies Record<ListTransactionTypesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom, dans n'importe quel ordre : « ls location » et
// « location ls » trouvent le même type.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) =>
      ilike(transactionTypes.name, `%${escapeLike(term)}%`)
    )
  )
}

export const TransactionTypesReadRepositoriesImpl: ITransactionTypesReadRepository =
  {
    async findById(id) {
      const [row] = await db
        .select()
        .from(transactionTypes)
        .where(and(eq(transactionTypes.id, id), notDeleted))
        .limit(1)
      return row ?? null
    },

    async findByName(name) {
      // Même expression que l'index unique `transaction_types_name_active_idx`.
      const [row] = await db
        .select()
        .from(transactionTypes)
        .where(
          and(sql`lower(${transactionTypes.name}) = lower(${name})`, notDeleted)
        )
        .limit(1)
      return row ?? null
    },

    async findPage(query) {
      const where = and(
        notDeleted,
        searchFilter(query.search),
        query.operator
          ? eq(transactionTypes.operator, query.operator)
          : undefined,
        query.commercialMode
          ? eq(transactionTypes.commercialMode, query.commercialMode)
          : undefined
      )
      const direction = query.orderDirection === "asc" ? asc : desc
      const [rows, [{ total }]] = await Promise.all([
        db
          .select()
          .from(transactionTypes)
          .where(where)
          // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
          .orderBy(
            direction(SORT_COLUMNS[query.orderBy]),
            asc(transactionTypes.id)
          )
          .limit(query.pageSize)
          .offset((query.page - 1) * query.pageSize),
        db.select({ total: count() }).from(transactionTypes).where(where),
      ])
      return { rows, total, totalPage: toPageCount(total, query.pageSize) }
    },

    async hasAny() {
      // Sans `notDeleted` : une ligne supprimée compte, la table a déjà été remplie.
      const [row] = await db
        .select({ id: transactionTypes.id })
        .from(transactionTypes)
        .limit(1)
      return row !== undefined
    },
  }
