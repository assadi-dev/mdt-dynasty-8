import type { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { AuditLogsSqlInsert } from "@/db/schemas"
import type { Permission } from "@/features/roles/entities/permissions"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { toMediaUrl } from "@/lib/media-url"

import {
  ACTIVITIES_PAGE_SIZE,
  ACTIVITY_KPI_KEYS,
  ACTIVITY_TYPES,
  type ActivityPage,
  type ActivitySummary,
  type AuditAuthor,
  type AuditLog,
  type AuditLogDetail,
  type RecordAudit,
} from "./dto/schema"
import { auditValidator } from "./dto/validator"
import {
  AUDIT_ACTION_CATALOG,
  AUDIT_SYSTEM_ONLY_CATEGORIES,
  categoryOf,
  normalizeSearchText,
} from "./entities/audit-catalog"
import { auditChanges, auditValues } from "./entities/audit-diff"
import { activityWindows } from "./entities/audit-period"
import {
  auditChangeViews,
  auditContext,
  auditCreatedClient,
  auditEntryViews,
  auditKindOf,
  auditReferenceLabel,
  auditSummary,
  auditTargetLabel,
  auditTitle,
} from "./entities/audit-view"
import type {
  AuditLogBaseRow,
  AuditLogDetailRow,
  AuditLogRow,
} from "./entities/repository"
import type { AuditServices } from "./entities/services"
import { AuditReadRepositoriesImpl } from "./repositories/read"
import { AuditWriteRepositoriesImpl } from "./repositories/write"

const AUDIT_LOG_NOT_FOUND = "Ligne du journal introuvable."
const AUDIT_ROW_WITHOUT_CATEGORY = "Cette action n'a pas de catégorie."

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
    // Sans date, la base date la ligne à l'écriture.
    ...(event.createdAt && { createdAt: event.createdAt }),
  }
}

// `accounts` appelle le journal (mot de passe, e-mail, déconnexion, connexion) : un import statique de `accounts/services` ici ferait un
// cycle de modules, qui détraque aussi les doublures des tests. Chargé à l'appel, comme `roles/` le fait d'`accounts` (cf.
// `decisions/page-roles.md`).
async function accounts() {
  return (await import("@/features/accounts/services")).AccountsServicesImpl
}

async function requirePermission(permission: Permission) {
  return (await accounts()).requirePermission(permission)
}

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Les catégories que ce lecteur n'a pas le droit de voir : celles que seul le rôle système lit (« privé »). Aucune pour le rôle système.
function hiddenCategoriesFor(currentUser: {
  role: { kind: string } | null
}): string[] {
  return currentUser.role?.kind === "system"
    ? []
    : [...AUDIT_SYSTEM_ONLY_CATEGORIES]
}

// Les créations d'un indicateur : les ventes et les locations sont les transactions créées, rangées par leur mode (la catégorie de la
// ligne) ; les biens et les clients, leurs créations.
const KPI_CREATION: Record<
  (typeof ACTIVITY_KPI_KEYS)[number],
  { action: string; category?: string }
> = {
  sales: { action: "transaction.created", category: "sale" },
  rentals: { action: "transaction.created", category: "rental" },
  properties: { action: "property.created" },
  clients: { action: "client.created" },
}

function creationsOf(
  rows: { action: string; category: string; total: number }[],
  key: (typeof ACTIVITY_KPI_KEYS)[number]
) {
  const { action, category } = KPI_CREATION[key]
  return rows
    .filter(
      (row) => row.action === action && (!category || row.category === category)
    )
    .reduce((sum, row) => sum + row.total, 0)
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
    summary: auditSummary(
      row.resource,
      row.action,
      row.changedFields,
      auditCreatedClient(row),
      context
    ),
    target: { id: row.targetId, label: auditTargetLabel(row) },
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
      inputClient: auditReferenceLabel(data.input, "clientId"),
      inputProperty: auditReferenceLabel(data.input, "propertyId"),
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
    const { rows, total } = await AuditReadRepositoriesImpl.findPage(params, {
      hiddenCategories: hiddenCategoriesFor(currentUser),
    })
    return toPaginated(rows.map(auditLogFactory), total, params)
  },

  async getById(id) {
    const currentUser = await requirePermission("audit-log:read-all")
    const row = await AuditReadRepositoriesImpl.findById(
      unwrap(auditValidator.validateId(id))
    )
    // Une ligne d'une catégorie que le lecteur ne voit pas est « introuvable », comme si elle n'existait pas : son existence ne se devine pas.
    if (!row || hiddenCategoriesFor(currentUser).includes(row.category)) {
      throw new NotFound(AUDIT_LOG_NOT_FOUND)
    }
    return auditLogDetailFactory(row)
  },

  async listMyActivities(dto = {}) {
    const { types, search, from, to, offset } = unwrap(
      auditValidator.validateListMyActivities(dto)
    )
    const currentUser = await requirePermission("audit-log:read")
    // Sans fiche employé, aucune action ne lui est attribuée.
    if (!currentUser.employeeId)
      return { items: [], total: 0, nextOffset: null }

    // Les mêmes lignes et les mêmes vues que la page admin, **bornées à la fiche de la session** : l'auteur ne vient jamais de la
    // requête. Un décalage s'arrondit à sa page (le serveur ne rend que des multiples de la taille de page).
    const page = Math.floor(offset / ACTIVITIES_PAGE_SIZE) + 1
    const params = unwrap(
      auditValidator.validateList({
        page,
        pageSize: ACTIVITIES_PAGE_SIZE,
        search,
        authorIds: [currentUser.employeeId],
        categories: types.length > 0 ? types : [...ACTIVITY_TYPES],
        from,
        to,
      })
    )
    const { rows, total } = await AuditReadRepositoriesImpl.findPage(params, {
      hiddenCategories: hiddenCategoriesFor(currentUser),
    })
    const loaded = (page - 1) * ACTIVITIES_PAGE_SIZE + rows.length
    return {
      items: rows.map(auditLogFactory),
      total,
      nextOffset: loaded < total ? loaded : null,
    } satisfies ActivityPage
  },

  async getMyActivitySummary(dto = {}) {
    const { from, to } = unwrap(auditValidator.validateActivitySummary(dto))
    const currentUser = await requirePermission("audit-log:read")
    const { current, previous } = activityWindows({ from, to })
    const countOf = async (window: { from: Date | null; to: Date | null }) => {
      // Sans fiche employé, rien n'est compté.
      if (!currentUser.employeeId) return []
      return AuditReadRepositoriesImpl.countCreations({
        authorId: currentUser.employeeId,
        ...window,
      })
    }
    const [now, before] = await Promise.all([
      countOf(current),
      // Sans début, pas de période précédente : pas d'écart.
      previous ? countOf(previous) : null,
    ])
    return {
      from: from ?? null,
      to: to ?? null,
      kpis: ACTIVITY_KPI_KEYS.map((key) => {
        const value = creationsOf(now, key)
        return {
          key,
          value,
          delta: before ? value - creationsOf(before, key) : null,
        }
      }),
    } satisfies ActivitySummary
  },

  async record(event) {
    await write([event])
  },

  async recordMany(events) {
    await write(events)
  },

  row(event) {
    const row = rowFactory(unwrap(auditValidator.validateRecord(event)), null)
    // Sans catégorie, la ligne n'a pas de place dans le journal : `validateRecord` l'a déjà refusée pour une transaction ou un lien
    // sans contexte, cette garde ne sert qu'au typage.
    if (!row) throw new BadRequest(AUDIT_ROW_WITHOUT_CATEGORY)
    return row
  },

  changes(resource, before, after) {
    return auditChanges(resource, before, after)
  },

  values(resource, source) {
    return auditValues(resource, source)
  },
}
