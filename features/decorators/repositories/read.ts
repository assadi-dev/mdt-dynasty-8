import { and, asc, count, desc, eq, exists, inArray, isNull } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { db } from "@/db"
import {
  decoratorWorks,
  decorators,
  medias,
  type DecoratorsSqlInfer,
  type MediasSqlInfer,
} from "@/db/schemas"
import type {
  CollectionClauses,
  CollectionConfig,
} from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type {
  ListCatalogDecoratorsQuery,
  ListDecoratorsQuery,
} from "../dto/schema"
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

// La page publique `/decorators`, ouverte à tout visiteur. **La recherche ne porte que sur ce que la carte montre** : le
// prénom, le nom et le type de décoration. Chercher dans le téléphone, l'email ou l'expérience (comme le back-office,
// `DECORATORS_COLLECTION`) laisserait deviner une coordonnée à force d'essais (« 555-90 » trouve quelqu'un ou non), même
// si la carte ne l'affiche pas. Le tri par nom suit le nom de famille, puis le prénom, puis l'id.
const CATALOG_DECORATORS_COLLECTION = {
  sortable: {
    lastName: [decorators.lastName, decorators.firstName],
    createdAt: decorators.createdAt,
  },
  tieBreaker: decorators.id,
  searchable: [
    decorators.firstName,
    decorators.lastName,
    decorators.decorationType,
  ],
  filters: {},
} satisfies CollectionConfig<ListCatalogDecoratorsQuery>

// Le média d'une réalisation, sous un autre nom que celui de la photo (`medias`, joint à la requête principale).
const workMedias = alias(medias, "work_medias")

// Le nombre de réalisations d'un décorateur, en sous-requête corrélée : celles dont le média n'est pas supprimé.
function worksCount() {
  return db.$count(
    decoratorWorks,
    and(
      eq(decoratorWorks.decoratorId, decorators.id),
      exists(
        db
          .select({ id: workMedias.id })
          .from(workMedias)
          .where(
            and(
              eq(workMedias.id, decoratorWorks.mediaId),
              isNull(workMedias.deletedAt)
            )
          )
      )
    )
  )
}

// Le décorateur, le fichier de sa photo et le nombre de ses réalisations. Un média supprimé en douce n'est la
// photo de personne.
function selectDecorators() {
  return db
    .select({
      decorator: decorators,
      media: medias,
      worksCount: worksCount(),
    })
    .from(decorators)
    .leftJoin(
      medias,
      and(eq(decorators.photoId, medias.id), isNull(medias.deletedAt))
    )
}

function rowFactory({
  decorator,
  media,
  worksCount,
}: {
  decorator: DecoratorsSqlInfer
  media: MediasSqlInfer | null
  worksCount: number
}): DecoratorRow {
  return { decorator, photoKey: media?.key ?? null, worksCount }
}

// Une page et le total des décorateurs (non supprimés) qui répondent au même `where` : les deux requêtes partent ensemble.
async function readPage({ where, orderBy, limit, offset }: CollectionClauses) {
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
}

export const DecoratorsReadRepositoriesImpl: IDecoratorsReadRepository = {
  async findById(id) {
    const [row] = await selectDecorators()
      .where(and(eq(decorators.id, id), notDeleted))
      .limit(1)
    return row ? rowFactory(row) : null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    const rows = await selectDecorators().where(
      and(inArray(decorators.id, ids), notDeleted)
    )
    return rows.map(rowFactory)
  },

  findPage(query) {
    return readPage(
      PaginationsServicesImpl.toClauses(query, DECORATORS_COLLECTION)
    )
  },

  findCatalogPage(query) {
    return readPage(
      PaginationsServicesImpl.toClauses(query, CATALOG_DECORATORS_COLLECTION)
    )
  },

  async findLatest(limit) {
    const rows = await selectDecorators()
      .where(notDeleted)
      // `id` départage les inscrits à la même seconde : sans lui, l'ordre pourrait changer d'une lecture à l'autre.
      .orderBy(desc(decorators.createdAt), desc(decorators.id))
      .limit(limit)
    return rows.map(rowFactory)
  },

  async isWork(mediaId) {
    const [row] = await db
      .select({ id: decoratorWorks.id })
      .from(decoratorWorks)
      .innerJoin(decorators, eq(decorators.id, decoratorWorks.decoratorId))
      .innerJoin(medias, eq(medias.id, decoratorWorks.mediaId))
      .where(
        and(
          eq(decoratorWorks.mediaId, mediaId),
          notDeleted,
          isNull(medias.deletedAt)
        )
      )
      .limit(1)
    return row !== undefined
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

  async findWorks(decoratorIds) {
    if (decoratorIds.length === 0) return []
    const rows = await db
      .select({ work: decoratorWorks, media: medias })
      .from(decoratorWorks)
      .innerJoin(medias, eq(medias.id, decoratorWorks.mediaId))
      .where(inArray(decoratorWorks.decoratorId, decoratorIds))
      // `id` départage deux rangs égaux (réordonnancements croisés).
      .orderBy(asc(decoratorWorks.position), asc(decoratorWorks.id))
    return rows.map(({ work, media }) => ({
      decoratorId: work.decoratorId,
      mediaId: work.mediaId,
      key: media.key,
      name: media.originalName,
      position: work.position,
      deleted: media.deletedAt !== null,
    }))
  },

  async findUsedWorkMediaIds(mediaIds) {
    if (mediaIds.length === 0) return []
    const rows = await db
      .select({ mediaId: decoratorWorks.mediaId })
      .from(decoratorWorks)
      .where(inArray(decoratorWorks.mediaId, mediaIds))
    return rows.map((row) => row.mediaId)
  },
}
