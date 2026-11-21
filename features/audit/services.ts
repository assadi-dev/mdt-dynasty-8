import type { AuditLogsSqlInsert } from "@/db/schemas"
import { ValidationError } from "@/lib/errors"

import type { RecordAudit } from "./dto/schema"
import { auditValidator } from "./dto/validator"
import {
  AUDIT_ACTION_CATALOG,
  categoryOf,
  normalizeSearchText,
} from "./entities/audit-catalog"
import { auditChanges, auditValues } from "./entities/audit-diff"
import type { AuditServices } from "./entities/services"
import { ActivitiesMock } from "./mocks/activities"
import { AuditWriteRepositoriesImpl } from "./repositories/write"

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

// L'utilisateur connecté, pour « Mes activités ». `accounts` appelle le journal (mot de passe, e-mail, déconnexion, connexion) : un import
// statique de `accounts/services` ici ferait un cycle de modules, qui détraque aussi les doublures des tests. Chargé à l'appel, comme
// `roles/` le fait d'`accounts` (cf. `decisions/page-roles.md`).
async function requireUser() {
  const { AccountsServicesImpl } = await import("@/features/accounts/services")
  return AccountsServicesImpl.requireUser()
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
