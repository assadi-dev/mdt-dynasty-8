import { and, count, desc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import {
  decorators,
  medias,
  type DecoratorsSqlInfer,
  type MediasSqlInfer,
} from "@/db/schemas"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type { ListDecoratorsQuery } from "../dto/schema"
import type {
  DecoratorRow,
  IDecoratorsReadRepository,
} from "../entities/repository"

const notDeleted = isNull(decorators.deletedAt)

const DECORATORS_COLLECTION = {
  sortable: {
    lastName: decorators.lastName,
    firstName: decorators.firstName,
    createdAt: decorators.createdAt,
    updatedAt: decorators.updatedAt,
  },
  tieBreaker: decorators.id,
  searchable: [
    decorators.firstName,
    decorators.lastName,
    decorators.phone,
    decorators.email,
    decorators.experience,
    decorators.decorationType,
  ],
  filters: {},
} satisfies CollectionConfig<ListDecoratorsQuery>

// Le décorateur et le fichier de sa photo. Un média supprimé en douce n'est la photo de personne.
function selectDecorators() {
  return db
    .select({ decorator: decorators, media: medias })
    .from(decorators)
    .leftJoin(
      medias,
      and(eq(decorators.photoId, medias.id), isNull(medias.deletedAt))
    )
}

function rowFactory({
  decorator,
  media,
}: {
  decorator: DecoratorsSqlInfer
  media: MediasSqlInfer | null
}): DecoratorRow {
  return { decorator, photoKey: media?.key ?? null }
}

export const DecoratorsReadRepositoriesImpl: IDecoratorsReadRepository = {
  async findById(id) {
    const [row] = await selectDecorators()
      .where(and(eq(decorators.id, id), notDeleted))
      .limit(1)
    return row ? rowFactory(row) : null
  },

  async findPage(query) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      DECORATORS_COLLECTION
    )
    const scope = and(notDeleted, where)
    const [rows, [{ total }]] = await Promise.all([
      selectDecorators()
        .where(scope)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(decorators).where(scope),
    ])
    return { rows: rows.map(rowFactory), total }
  },

  async findLatest(limit) {
    const rows = await selectDecorators()
      .where(notDeleted)
      // `id` départage les inscrits à la même seconde : sans lui, l'ordre pourrait changer d'une lecture à l'autre.
      .orderBy(desc(decorators.createdAt), desc(decorators.id))
      .limit(limit)
    return rows.map(rowFactory)
  },

  async isPhoto(mediaId) {
    const [row] = await db
      .select({ id: decorators.id })
      .from(decorators)
      .innerJoin(medias, eq(medias.id, decorators.photoId))
      .where(
        and(
          eq(decorators.photoId, mediaId),
          notDeleted,
          isNull(medias.deletedAt)
        )
      )
      .limit(1)
    return row !== undefined
  },
}
