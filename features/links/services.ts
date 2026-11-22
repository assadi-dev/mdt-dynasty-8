import type { z } from "zod"

import { ENV } from "@/core/env"
import { Forbidden, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { BookmarksSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"
import { auditSafely } from "@/lib/audit-safely"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import {
  isInternalPath,
  type DeleteManyLinksResult,
  type Link,
  type LinkFrameStatus,
  type UpdateLinkDto,
} from "./dto/schema"
import { linksValidator } from "./dto/validator"
import type {
  BookmarksSqlUpdate,
  FramePolicy,
  LinksDeleteScope,
} from "./entities/repository"
import type { LinksServices } from "./entities/services"
import { LinksReadRepositoriesImpl } from "./repositories/read"
import { LinksWriteRepositoriesImpl } from "./repositories/write"

const LINK_NOT_FOUND = "Lien introuvable."
const NO_EMPLOYEE =
  "Votre compte n'est lié à aucune fiche employé : vous ne pouvez pas ajouter de lien."
const AGENCY_LINK_IGNORED =
  "Supprimer un lien de l'agence demande la permission de publier."
const PUBLISH: Permission = "link:publish"

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Un lien public appartient à toute la direction : le créer, le modifier, le supprimer ou changer
// sa visibilité demande `link:publish`, en plus de l'action elle-même.
function requirePublish(user: CurrentUser) {
  const granted = user.role?.permissions ?? []
  if (!RolesServicesImpl.hasPermission(granted, PUBLISH)) {
    throw new ForbiddenError(PUBLISH)
  }
}

async function findVisible(id: string, user: CurrentUser) {
  const row = await LinksReadRepositoriesImpl.findVisibleById(
    unwrap(linksValidator.validateId(id)),
    user.employeeId
  )
  if (!row) throw new NotFound(LINK_NOT_FOUND)
  return row
}

function linkFactory(row: BookmarksSqlInfer): Link {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    url: row.url,
    isPublic: row.isPublic,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Une description vide = pas de description (null en base). Les champs absents ne sont pas touchés.
function updateFactory({
  description,
  ...fields
}: UpdateLinkDto): BookmarksSqlUpdate {
  return {
    ...fields,
    ...(description !== undefined && { description: description || null }),
  }
}

// Ce que la suppression multiple peut toucher : les liens personnels de l'utilisateur (un lien personnel
// visible est toujours le sien) et, avec `link:publish`, les liens de l'agence : la même règle que la
// suppression d'un lien par sa carte.
function deleteScopeFactory(user: CurrentUser): LinksDeleteScope {
  return {
    employeeId: user.employeeId,
    publicLinks: RolesServicesImpl.hasPermission(
      user.role?.permissions ?? [],
      PUBLISH
    ),
  }
}

function isDeletable(row: BookmarksSqlInfer, scope: LinksDeleteScope) {
  if (row.isPublic) return scope.publicLinks
  return scope.employeeId !== null && row.employeeId === scope.employeeId
}

// Lien par lien : un id absent des liens supprimés est soit un lien de l'agence que l'utilisateur ne
// peut pas supprimer ainsi (ignoré), soit un lien qui n'existe pas ou n'est pas visible. Les deux
// listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  deleted: Set<string>,
  agencyIds: Set<string>
): DeleteManyLinksResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({
        id,
        reason: agencyIds.has(id) ? AGENCY_LINK_IGNORED : LINK_NOT_FOUND,
      })),
  }
}

// ---- Journal d'audit des liens (`decisions/historique-des-actions.md`, catégorie « agence ») -----------------------------------------

// Un lien tel que le journal le compare : son titre, sa description (facultative), son adresse et sa portée (lien de l'agence ou favori
// personnel). Les liens personnels sont journalisés aussi (décidé le 22/11/2026).
const auditSourceFactory = (
  link: Pick<BookmarksSqlInfer, "title" | "description" | "url" | "isPublic">
) => ({
  title: link.title,
  description: link.description,
  url: link.url,
  isPublic: link.isPublic,
})

// L'événement du journal d'un lien : son titre figé ; son adresse (et son ancien titre, en cas de renommage) sont cherchables. **La
// portée est écrite dans le `context`** (`linkScope`) : elle range la ligne dans « agence » (un lien public) ou dans « compte » (un
// favori personnel). Un lien qui change de portée est de l'agence, qu'il le devienne ou qu'il cesse de l'être.
function linkEventFactory(
  user: CurrentUser,
  action: "link.created" | "link.updated" | "link.deleted",
  link: Pick<BookmarksSqlInfer, "id" | "title" | "url">,
  data: Omit<NonNullable<RecordAuditDto["data"]>, "context">,
  { agency, formerTitle }: { agency: boolean; formerTitle?: string }
): RecordAuditDto {
  return {
    authorId: user.employeeId,
    action,
    targetId: link.id,
    targetLabel: link.title,
    searchTerms: [
      link.url,
      formerTitle && formerTitle !== link.title ? formerTitle : null,
    ].filter((term): term is string => Boolean(term)),
    data: { ...data, context: { linkScope: agency ? "agency" : "personal" } },
  }
}

// `link.deleted` : l'instantané du lien supprimé.
function deletedEvent(user: CurrentUser, link: BookmarksSqlInfer) {
  return linkEventFactory(
    user,
    "link.deleted",
    link,
    { snapshot: AuditServicesImpl.values("link", auditSourceFactory(link)) },
    { agency: link.isPublic }
  )
}

// Une source de `frame-ancestors` laisse-t-elle l'app afficher la page ? `'self'` désigne le site
// lui-même, jamais l'app ; `'none'` ne laisse personne.
function sourceAllows(source: string, app: URL) {
  if (source === "*") return true
  if (source === `${app.protocol}`) return true
  const normalized = source.replace(/\/$/, "")
  if (normalized === app.origin || normalized === app.host) return true
  const wildcard = normalized.match(/^(?:https?:\/\/)?\*\.(.+)$/)
  return wildcard ? app.hostname.endsWith(`.${wildcard[1]}`) : false
}

// D'après ses en-têtes, la page accepte-t-elle d'être affichée dans l'app ? `frame-ancestors`
// prime sur `X-Frame-Options`, comme dans les navigateurs. Plusieurs politiques (en-têtes répétés,
// joints par une virgule) doivent toutes l'accepter.
function frameStatusFactory(policy: FramePolicy, app: URL): LinkFrameStatus {
  const ancestors = (policy.contentSecurityPolicy ?? "")
    .split(",")
    .flatMap((csp) =>
      csp
        .split(";")
        .map((directive) => directive.trim().split(/\s+/))
        .filter(([name]) => name?.toLowerCase() === "frame-ancestors")
        .map(([, ...sources]) => sources)
    )
  if (ancestors.length > 0) {
    return ancestors.every((sources) =>
      sources.some((source) => sourceAllows(source, app))
    )
      ? "embeddable"
      : "refused"
  }
  // DENY, SAMEORIGIN (l'app n'est pas le site), ALLOW-FROM (abandonné par les navigateurs).
  return policy.xFrameOptions ? "refused" : "embeddable"
}

export const LinksServicesImpl: LinksServices = {
  async getById(id) {
    const user = await AccountsServicesImpl.requirePermission("link:read")
    return linkFactory(await findVisible(id, user))
  },

  async collections(query = {}) {
    const user = await AccountsServicesImpl.requirePermission("link:read")
    const params = unwrap(linksValidator.validateList(query))
    const { rows, total } = await LinksReadRepositoriesImpl.findPage(
      params,
      user.employeeId
    )
    return toPaginated(rows.map(linkFactory), total, params)
  },

  async create(dto) {
    const user = await AccountsServicesImpl.requirePermission("link:create")
    const data = unwrap(linksValidator.validateCreate(dto))
    // Un lien appartient à la fiche employé de son auteur : un compte sans fiche n'en a pas.
    if (!user.employeeId) throw new Forbidden(NO_EMPLOYEE)
    if (data.isPublic) requirePublish(user)
    const row = await LinksWriteRepositoriesImpl.create({
      ...data,
      description: data.description || null,
      employeeId: user.employeeId,
    })
    const event = await auditSafely(() =>
      linkEventFactory(
        user,
        "link.created",
        row,
        { input: AuditServicesImpl.values("link", auditSourceFactory(row)) },
        { agency: row.isPublic }
      )
    )
    if (event) await AuditServicesImpl.record(event)
    return linkFactory(row)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission("link:update")
    const link = await findVisible(id, user)
    const data = unwrap(linksValidator.validateUpdate(dto))
    if (link.isPublic || data.isPublic !== undefined) requirePublish(user)
    const row = await LinksWriteRepositoriesImpl.update(
      link.id,
      updateFactory(data)
    )
    if (!row) throw new NotFound(LINK_NOT_FOUND)
    // `link` est le lien lu avant l'écriture ; rien n'est écrit quand rien ne change (mêmes valeurs renvoyées).
    const event = await auditSafely(() => {
      const changes = AuditServicesImpl.changes(
        "link",
        auditSourceFactory(link),
        auditSourceFactory(row)
      )
      return changes.length === 0
        ? null
        : linkEventFactory(
            user,
            "link.updated",
            row,
            { changes },
            { agency: link.isPublic || row.isPublic, formerTitle: link.title }
          )
    })
    if (event) await AuditServicesImpl.record(event)
    return linkFactory(row)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission("link:delete")
    const link = await findVisible(id, user)
    if (link.isPublic) requirePublish(user)
    if (!(await LinksWriteRepositoriesImpl.delete(link.id))) {
      throw new NotFound(LINK_NOT_FOUND)
    }
    const event = await auditSafely(() => deletedEvent(user, link))
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission("link:delete")
    const { ids } = unwrap(linksValidator.validateDeleteMany(dto))
    const visible = await LinksReadRepositoriesImpl.findVisibleByIds(
      ids,
      user.employeeId
    )
    const scope = deleteScopeFactory(user)
    const allowed = visible
      .filter((row) => isDeletable(row, scope))
      .map((row) => row.id)
    const deleted =
      allowed.length > 0
        ? await LinksWriteRepositoriesImpl.deleteMany(allowed, scope)
        : []
    // Une ligne par lien réellement supprimé, en un lot (`batchId`), dans l'ordre de la demande.
    const deletedIds = new Set(deleted)
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const link = visible.find((row) => row.id === id)
        return link && deletedIds.has(id) ? [deletedEvent(user, link)] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return manyResultFactory(
      ids,
      deletedIds,
      new Set(visible.filter((row) => row.isPublic).map((row) => row.id))
    )
  },

  async frame(id) {
    const user = await AccountsServicesImpl.requirePermission("link:read")
    const link = await findVisible(id, user)
    // Une page de l'application s'ouvre directement : rien à vérifier.
    if (isInternalPath(link.url)) return { status: "internal" }
    // Le navigateur intégré n'ouvre que `https://` : une page `http://` serait de toute façon
    // bloquée dans une app servie en https (contenu mixte).
    if (new URL(link.url).protocol !== "https:") return { status: "insecure" }
    const policy = await LinksReadRepositoriesImpl.findFramePolicy(link.url)
    if (!policy) return { status: "unreachable" }
    return { status: frameStatusFactory(policy, new URL(ENV.BETTER_AUTH_URL)) }
  },
}
