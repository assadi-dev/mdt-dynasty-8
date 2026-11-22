import type { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { AuditLogsSqlInsert } from "@/db/schemas"
import type { Permission } from "@/features/roles/entities/permissions"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { toMediaUrl } from "@/lib/media-url"

import type {
  AuditAuthor,
  AuditLog,
  AuditLogDetail,
  RecordAudit,
} from "./dto/schema"
import { auditValidator } from "./dto/validator"
import {
  AUDIT_ACTION_CATALOG,
  categoryOf,
  normalizeSearchText,
} from "./entities/audit-catalog"
import { auditChanges, auditValues } from "./entities/audit-diff"
import {
  auditChangeViews,
  auditContext,
  auditEntryViews,
  auditKindOf,
  auditSummary,
  auditTitle,
} from "./entities/audit-view"
import type {
  AuditLogBaseRow,
  AuditLogDetailRow,
  AuditLogRow,
} from "./entities/repository"
import type { AuditServices } from "./entities/services"
import { ActivitiesMock } from "./mocks/activities"
import { AuditReadRepositoriesImpl } from "./repositories/read"
import { AuditWriteRepositoriesImpl } from "./repositories/write"

const AUDIT_LOG_NOT_FOUND = "Ligne du journal introuvable."

// La ligne à écrire pour une action validée. La catégorie vient du catalogue (ou du mode d'une transaction), jamais de l'appelant ;
// `searchText` réunit le nom de la cible et ses termes de recherche, sans casse ni accents.
function rowFactory(
  event: RecordAudit,
  batchId: string | null
): AuditLogsSqlInsert | null {
  const category = categoryOf(event.action, event.data.context)
  if (!category) return null
  return {
    authorId: event.authorId,
    action: event.action,
    resource: AUDIT_ACTION_CATALOG[event.action].resource,
    category,
    targetId: event.targetId,
    targetLabel: event.targetLabel,
    searchText: normalizeSearchText(
      [event.targetLabel, ...event.searchTerms].filter(Boolean).join(" ")
    ),
    batchId: event.batchId ?? batchId,
    data: event.data,
  }
}

// `accounts` appelle le journal (mot de passe, e-mail, déconnexion, connexion) : un import statique de `accounts/services` ici ferait un
// cycle de modules, qui détraque aussi les doublures des tests. Chargé à l'appel, comme `roles/` le fait d'`accounts` (cf.
// `decisions/page-roles.md`).
async function accounts() {
  return (await import("@/features/accounts/services")).AccountsServicesImpl
}

async function requireUser() {
  return (await accounts()).requireUser()
}

async function requirePermission(permission: Permission) {
  return (await accounts()).requirePermission(permission)
}

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// L'auteur d'une ligne, lu sur sa fiche : « Prénom Nom », sa photo (adresse signée par `toMediaUrl`) et son grade. Une action sans
// employé (le seed, la reprise de la V1) n'a pas d'auteur.
function authorFactory(row: AuditLogBaseRow): AuditAuthor | null {
  if (
    !row.authorId ||
    row.authorFirstName === null ||
    row.authorLastName === null
  ) {
    return null
  }
  return {
    id: row.authorId,
    firstName: row.authorFirstName,
    lastName: row.authorLastName,
    photoUrl: row.authorPhotoKey ? toMediaUrl(row.authorPhotoKey) : null,
    role: row.authorRole,
  }
}

// Une ligne de la liste, en vue : le titre et le résumé se calculent depuis le catalogue, jamais depuis un texte stocké.
function auditLogFactory(row: AuditLogRow): AuditLog {
  const context = auditContext(row.context)
  const mode = context.commercialMode
  return {
    id: row.id,
    createdAt: row.createdAt,
    action: row.action,
    resource: row.resource,
    category: row.category,
    title: auditTitle(row.action, context),
    summary: auditSummary(row.resource, row.action, row.changedFields),
    target: { id: row.targetId, label: row.targetLabel },
    author: authorFactory(row),
    batchId: row.batchId,
    commercialMode: mode === "rental" || mode === "sale" ? mode : null,
    amount: typeof row.amount === "number" ? row.amount : null,
    restorable: row.restorable,
  }
}

// Le détail : la même ligne, plus ce que sa forme porte (`changes`, `input` ou `snapshot`) en libellé / valeur. Le contexte et le
// total viennent du `data` chargé en entier.
function auditLogDetailFactory(row: AuditLogDetailRow): AuditLogDetail {
  const { data } = row
  const total = data.input?.total ?? data.snapshot?.total
  return {
    ...auditLogFactory({
      ...row,
      context: data.context,
      changedFields: (data.changes ?? []).map((change) => change.field),
      amount: typeof total === "number" ? total : null,
    }),
    kind: auditKindOf(row.action),
    version: data.v ?? 1,
    changes: auditChangeViews(row.resource, data.changes),
    input: auditEntryViews(row.resource, data.input),
    snapshot: auditEntryViews(row.resource, data.snapshot),
    context: auditContext(data.context),
  }
}

// Le journal ne fait jamais échouer l'action : tout est attrapé ici et consigné.
async function write(events: unknown[]) {
  try {
    const parsed = events.flatMap((event) => {
      const result = auditValidator.validateRecord(event)
      if (!result.success) {
        console.error(
          "[audit] Action non journalisée (forme invalide).",
          result.error
        )
        return []
      }
      return [result.data]
    })
    // Les lignes d'une action groupée partagent un lot ; une action seule n'en a pas.
    const batchId = parsed.length > 1 ? crypto.randomUUID() : null
    const rows = parsed.flatMap((event) => {
      const row = rowFactory(event, batchId)
      return row ? [row] : []
    })
    if (rows.length === 0) return
    await AuditWriteRepositoriesImpl.createMany(rows)
  } catch (error) {
    console.error("[audit] Action non journalisée (écriture refusée).", error)
  }
}

export const AuditServicesImpl: AuditServices = {
  async collections(query = {}) {
    const currentUser = await requirePermission("audit-log:read-all")
    const params = unwrap(auditValidator.validateList(query))
    // « À restaurer » est l'écran du rôle système : la restauration lui est réservée (`audit-log:restore`).
    if (params.restorable && currentUser.role?.kind !== "system") {
      throw new ForbiddenError("audit-log:restore")
    }
    const { rows, total } = await AuditReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(auditLogFactory), total, params)
  },

  async getById(id) {
    await requirePermission("audit-log:read-all")
    const row = await AuditReadRepositoriesImpl.findById(
      unwrap(auditValidator.validateId(id))
    )
    if (!row) throw new NotFound(AUDIT_LOG_NOT_FOUND)
    return auditLogDetailFactory(row)
  },

  async listMyActivities(dto = {}) {
    const result = auditValidator.validateListMyActivities(dto)
    if (!result.success) throw new ValidationError(result.error)
    await requireUser()
    return ActivitiesMock.list(result.data)
  },

  async getMyActivitySummary(dto = {}) {
    const result = auditValidator.validateActivitySummary(dto)
    if (!result.success) throw new ValidationError(result.error)
    await requireUser()
    return ActivitiesMock.summary(result.data.period)
  },

  async record(event) {
    await write([event])
  },

  async recordMany(events) {
    await write(events)
  },

  changes(resource, before, after) {
    return auditChanges(resource, before, after)
  },

  values(resource, source) {
    return auditValues(resource, source)
  },
}
