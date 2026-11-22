import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNull,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { transactionTypes, zones } from "@/db/schemas"

import {
  TRANSACTION_TYPE_NO_ZONE,
  type ListTransactionTypesQuery,
} from "../dto/schema"
import type { ITransactionTypesReadRepository } from "../entities/repository"

// Les types supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(transactionTypes.deletedAt)

const SORT_COLUMNS = {
  name: transactionTypes.name,
  value: transactionTypes.value,
  createdAt: transactionTypes.createdAt,
  updatedAt: transactionTypes.updatedAt,
} satisfies Record<ListTransactionTypesQuery["orderBy"], AnyColumn>

// Le type et le nom de son secteur. La jointure est gauche : une marge sans secteur (ou dont le secteur est
// supprimé) reste dans la liste, avec `zoneName: null`.
function selectTypes() {
  return db
    .select({ ...getTableColumns(transactionTypes), zoneName: zones.name })
    .from(transactionTypes)
    .leftJoin(
      zones,
      and(eq(zones.id, transactionTypes.zoneId), isNull(zones.deletedAt))
    )
}

// Le filtre « Secteur » : les marges de l'un des secteurs demandés ; `TRANSACTION_TYPE_NO_ZONE` parmi eux garde aussi
// celles sans secteur.
function zoneFilter(zoneIds: string[] | undefined): SQL | undefined {
  if (!zoneIds) return undefined
  const ids = zoneIds.filter((id) => id !== TRANSACTION_TYPE_NO_ZONE)
  return or(
    ids.length > 0 ? inArray(transactionTypes.zoneId, ids) : undefined,
    ids.length < zoneIds.length ? isNull(transactionTypes.zoneId) : undefined
  )
}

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
      const [row] = await selectTypes()
        .where(and(eq(transactionTypes.id, id), notDeleted))
        .limit(1)
      return row ?? null
    },

    async findByIds(ids) {
      if (ids.length === 0) return []
      return selectTypes().where(
        and(inArray(transactionTypes.id, ids), notDeleted)
      )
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
          : undefined,
        zoneFilter(query.zoneIds)
      )
      const direction = query.orderDirection === "asc" ? asc : desc
      const [rows, [{ total }]] = await Promise.all([
        selectTypes()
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
