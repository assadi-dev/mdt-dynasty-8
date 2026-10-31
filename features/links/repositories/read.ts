import { and, count, desc, eq, inArray, isNull, or } from "drizzle-orm"

import { db } from "@/db"
import { bookmarks } from "@/db/schemas"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import { isPublicWebUrl, type ListLinksQuery } from "../dto/schema"
import type { ILinksReadRepository } from "../entities/repository"

// Les liens supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(bookmarks.deletedAt)

// Un employé voit les liens publics et ses propres liens personnels, jamais ceux des autres. Un
// compte sans fiche employé (`null`) n'a pas de lien à lui : il ne voit que les liens publics.
const visibleTo = (employeeId: string | null) =>
  and(
    notDeleted,
    employeeId === null
      ? eq(bookmarks.isPublic, true)
      : or(eq(bookmarks.isPublic, true), eq(bookmarks.employeeId, employeeId))
  )

const LINKS_COLLECTION = {
  sortable: {
    title: bookmarks.title,
    createdAt: bookmarks.createdAt,
    updatedAt: bookmarks.updatedAt,
  },
  tieBreaker: bookmarks.id,
  searchable: [bookmarks.title, bookmarks.description, bookmarks.url],
  filters: {
    isPublic: (value) => eq(bookmarks.isPublic, value),
  },
} satisfies CollectionConfig<ListLinksQuery>

// Vérification de l'affichage : une page qui ne répond pas en 5 s est déclarée injoignable, et on
// ne suit pas plus de 5 redirections.
const FRAME_CHECK_TIMEOUT_MS = 5000
const MAX_REDIRECTS = 5

export const LinksReadRepositoriesImpl: ILinksReadRepository = {
  async findVisibleById(id, employeeId) {
    const [row] = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.id, id), visibleTo(employeeId)))
      .limit(1)
    return row ?? null
  },

  async findVisibleByIds(ids, employeeId) {
    return db
      .select()
      .from(bookmarks)
      .where(and(inArray(bookmarks.id, ids), visibleTo(employeeId)))
  },

  async findPage(query, employeeId) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      LINKS_COLLECTION
    )
    const scope = and(visibleTo(employeeId), where)
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(bookmarks)
        .where(scope)
        // Les liens publics de la direction d'abord, puis les liens personnels.
        .orderBy(desc(bookmarks.isPublic), ...orderBy)
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(bookmarks).where(scope),
    ])
    return { rows, total }
  },

  // Les redirections sont suivies à la main : chaque adresse doit rester une adresse publique, pour
  // que le serveur de l'app ne serve jamais à interroger un service interne. Seuls les en-têtes
  // comptent : le corps de la page n'est pas lu.
  async findFramePolicy(url) {
    let current = url
    try {
      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        if (!isPublicWebUrl(current)) return null
        const response = await fetch(current, {
          redirect: "manual",
          signal: AbortSignal.timeout(FRAME_CHECK_TIMEOUT_MS),
          headers: { Accept: "text/html" },
        })
        await response.body?.cancel()
        const location = response.headers.get("location")
        if (response.status >= 300 && response.status < 400 && location) {
          current = new URL(location, current).toString()
          continue
        }
        return {
          xFrameOptions: response.headers.get("x-frame-options"),
          contentSecurityPolicy: response.headers.get(
            "content-security-policy"
          ),
        }
      }
      return null
    } catch {
      // Pas de réponse (délai dépassé, DNS, certificat) : la page reste à essayer dans le navigateur.
      return null
    }
  },
}
