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

import { db } from "@/db"
import { clientDocuments, medias } from "@/db/schemas"

import type { ListClientDocumentsQuery } from "../dto/schema"
import type { IClientDocumentsReadRepository } from "../entities/repository"

const SORT_COLUMNS = {
  createdAt: clientDocuments.createdAt,
  title: clientDocuments.title,
} satisfies Record<ListClientDocumentsQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le titre, la description ou le nom du fichier, dans n'importe quel ordre.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(
        ilike(clientDocuments.title, pattern),
        ilike(clientDocuments.description, pattern),
        ilike(medias.originalName, pattern)
      )
    })
  )
}

// Un document supprimé en douce ou dont le média l'est n'est jamais rendu.
const visible = and(isNull(clientDocuments.deletedAt), isNull(medias.deletedAt))

export const ClientDocumentsReadRepositoriesImpl: IClientDocumentsReadRepository =
  {
    async findPage(clientId, query) {
      const where = and(
        eq(clientDocuments.clientId, clientId),
        visible,
        searchFilter(query.search)
      )
      const direction = query.orderDirection === "asc" ? asc : desc
      const [rows, [{ total }]] = await Promise.all([
        db
          .select({ document: clientDocuments, media: medias })
          .from(clientDocuments)
          .innerJoin(medias, eq(medias.id, clientDocuments.mediaId))
          .where(where)
          // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
          .orderBy(
            direction(SORT_COLUMNS[query.orderBy]),
            asc(clientDocuments.id)
          )
          .limit(query.pageSize)
          .offset((query.page - 1) * query.pageSize),
        db
          .select({ total: count() })
          .from(clientDocuments)
          .innerJoin(medias, eq(medias.id, clientDocuments.mediaId))
          .where(where),
      ])
      return { rows, total }
    },

    async findById(clientId, id) {
      const [row] = await db
        .select({ document: clientDocuments, media: medias })
        .from(clientDocuments)
        .innerJoin(medias, eq(medias.id, clientDocuments.mediaId))
        .where(
          and(
            eq(clientDocuments.id, id),
            eq(clientDocuments.clientId, clientId),
            visible
          )
        )
        .limit(1)
      return row ?? null
    },
  }
