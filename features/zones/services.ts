import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { ZonesSqlInfer, ZonesSqlInsert } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { auditSafely } from "@/lib/audit-safely"
import { ValidationError } from "@/lib/errors"

import {
  type DeleteManyZonesResult,
  type Zone,
  type ZoneWithUsage,
} from "./dto/schema"
import { zonesValidator } from "./dto/validator"
import type { ZonesSqlUpdate, ZoneUsageRow } from "./entities/repository"
import type { ZonesServices } from "./entities/services"
import { ZonesReadRepositoriesImpl } from "./repositories/read"
import { ZonesWriteRepositoriesImpl } from "./repositories/write"

const ZONE_NOT_FOUND = "Zone introuvable."
const ZONE_NAME_TAKEN = "Une zone porte déjà ce nom."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function zoneFactory(row: ZonesSqlInfer): Zone {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function zoneWithUsageFactory(row: ZoneUsageRow): ZoneWithUsage {
  return { ...zoneFactory(row), transactionTypeCount: row.transactionTypeCount }
}

// Pourquoi une zone ne se supprime pas : des marges l'ont pour secteur. Écrit pour l'utilisateur (le mot de
// l'interface est « marge »).
function zoneInUseReason(count: number) {
  return count > 1
    ? `Ce secteur est utilisé par ${count} marges. Retirez-le d'abord de ces marges.`
    : "Ce secteur est utilisé par 1 marge. Retirez-le d'abord de cette marge."
}

// Une description vide (ou faite d'espaces) est une description absente : la base ne garde que du
// texte ou `null`. Un champ non envoyé reste non envoyé (modification partielle).
function writeDataFactory<T extends ZonesSqlUpdate>(data: T): T {
  if (data.description === undefined) return data
  return { ...data, description: data.description?.trim() || null }
}

// Un id qui n'a pas été supprimé est en `fail` : parce qu'une marge utilise la zone (`inUse`, son nombre de
// marges), sinon parce qu'elle n'existe pas ou est déjà supprimée. Les deux listes gardent l'ordre de la
// demande.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>,
  inUse: Map<string, number>
): DeleteManyZonesResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({
        id,
        reason: inUse.has(id)
          ? zoneInUseReason(inUse.get(id) ?? 0)
          : ZONE_NOT_FOUND,
      })),
  }
}

// Les zones du fichier d'amorçage qu'il reste à créer : ni un nom déjà en base (`knownNames`, supprimées
// comprises), ni un doublon du fichier (casse ignorée, le premier gagne) — l'index unique sur `lower(name)` ferait
// échouer toute l'insertion.
function seedRowsFactory(
  rows: ZonesSqlInsert[],
  knownNames: string[]
): ZonesSqlInsert[] {
  const seen = new Set(knownNames.map((name) => name.toLowerCase()))
  return rows.filter(({ name }) => {
    const key = name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// ---- Journal d'audit des secteurs (`decisions/historique-des-actions.md`, catégorie « agence ») -----------------------------------

// Un secteur tel que le journal le compare : son nom et sa description (facultative).
const auditSourceFactory = (
  zone: Pick<ZonesSqlInfer, "name" | "description">
) => ({
  name: zone.name,
  description: zone.description,
})

// L'événement du journal d'un secteur : son nom figé, et l'ancien nom (en cas de renommage) cherchable.
function zoneEventFactory(
  authorId: string | null,
  action: "zone.created" | "zone.updated" | "zone.deleted",
  zone: Pick<ZonesSqlInfer, "id" | "name">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: zone.id,
    targetLabel: zone.name,
    searchTerms: formerName && formerName !== zone.name ? [formerName] : [],
    data,
  }
}

// L'auteur : la fiche de l'employé qui agit (`null` pour un compte sans fiche).
const authorOf = (user: { employeeId?: string | null }) =>
  user.employeeId ?? null

// Les secteurs que l'on va supprimer, relus **avant** la suppression (ensuite ils ne se lisent plus), avec le nombre d'employés
// que la suppression désaffecte. `null` si la lecture échoue : l'action se fait, la ligne manque.
async function readDeletionForAudit(ids: string[]) {
  return auditSafely(async () => {
    const [rows, employeeCounts] = await Promise.all([
      ZonesReadRepositoriesImpl.findByIds(ids),
      ZonesReadRepositoriesImpl.countEmployees(ids),
    ])
    return { rows: new Map(rows.map((row) => [row.id, row])), employeeCounts }
  })
}

// `zone.deleted` d'un secteur supprimé : l'instantané (nom, description) et, quand des employés y étaient affectés, leur nombre.
function deletedEvent(
  authorId: string | null,
  row: ZonesSqlInfer,
  employeeCount: number
) {
  return zoneEventFactory(authorId, "zone.deleted", row, {
    snapshot: AuditServicesImpl.values("zone", auditSourceFactory(row)),
    ...(employeeCount > 0 && { context: { employeeCount } }),
  })
}

// Le nom doit être libre, ou être celui de la zone modifiée (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await ZonesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(ZONE_NAME_TAKEN)
  }
}

export const ZonesServicesImpl: ZonesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("zone:read")
    const row = await ZonesReadRepositoriesImpl.findById(
      unwrap(zonesValidator.validateId(id))
    )
    if (!row) throw new NotFound(ZONE_NOT_FOUND)
    return zoneFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("zone:read")
    const params = unwrap(zonesValidator.validateList(query))
    const { rows, total } = await ZonesReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(zoneWithUsageFactory), total, params)
  },

  async create(dto) {
    const user = await AccountsServicesImpl.requirePermission("zone:create")
    const data = writeDataFactory(unwrap(zonesValidator.validateCreate(dto)))
    await assertNameAvailable(data.name)
    const row = await ZonesWriteRepositoriesImpl.create(data)
    const event = await auditSafely(() =>
      zoneEventFactory(authorOf(user), "zone.created", row, {
        input: AuditServicesImpl.values("zone", auditSourceFactory(row)),
      })
    )
    if (event) await AuditServicesImpl.record(event)
    return zoneFactory(row)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission("zone:update")
    const zoneId = unwrap(zonesValidator.validateId(id))
    const data = writeDataFactory(unwrap(zonesValidator.validateUpdate(dto)))
    if (data.name !== undefined) await assertNameAvailable(data.name, zoneId)
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await auditSafely(() =>
      ZonesReadRepositoriesImpl.findById(zoneId)
    )
    const row = await ZonesWriteRepositoriesImpl.update(zoneId, data)
    if (!row) throw new NotFound(ZONE_NOT_FOUND)
    // Rien n'est écrit quand rien ne change (même nom, même description).
    const event = await auditSafely(() => {
      if (!before) return null
      const changes = AuditServicesImpl.changes(
        "zone",
        auditSourceFactory(before),
        auditSourceFactory(row)
      )
      return changes.length === 0
        ? null
        : zoneEventFactory(
            authorOf(user),
            "zone.updated",
            row,
            { changes },
            before.name
          )
    })
    if (event) await AuditServicesImpl.record(event)
    return zoneFactory(row)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission("zone:delete")
    const zoneId = unwrap(zonesValidator.validateId(id))
    // Une marge qui a la zone pour secteur la retient : on refuse (Conflict) plutôt que de lui retirer son
    // secteur en silence.
    const inUse = await ZonesReadRepositoriesImpl.countTransactionTypes([
      zoneId,
    ])
    if (inUse.has(zoneId)) {
      throw new Conflict(zoneInUseReason(inUse.get(zoneId) ?? 0))
    }
    const before = await readDeletionForAudit([zoneId])
    if (!(await ZonesWriteRepositoriesImpl.delete(zoneId))) {
      throw new NotFound(ZONE_NOT_FOUND)
    }
    const event = await auditSafely(() => {
      const row = before?.rows.get(zoneId)
      return row
        ? deletedEvent(
            authorOf(user),
            row,
            before?.employeeCounts.get(zoneId) ?? 0
          )
        : null
    })
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission("zone:delete")
    const { ids } = unwrap(zonesValidator.validateDeleteMany(dto))
    const inUse = await ZonesReadRepositoriesImpl.countTransactionTypes(ids)
    // Les zones retenues par une marge ne sont pas envoyées à la suppression : elles sont en `fail`.
    const deletable = ids.filter((id) => !inUse.has(id))
    const before =
      deletable.length > 0 ? await readDeletionForAudit(deletable) : null
    const deleted = new Set(
      deletable.length > 0
        ? await ZonesWriteRepositoriesImpl.deleteMany(deletable)
        : []
    )
    // Une ligne par secteur réellement supprimé, en un lot (`batchId`), dans l'ordre de la demande.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.rows.get(id)
        return deleted.has(id) && row
          ? [
              deletedEvent(
                authorOf(user),
                row,
                before?.employeeCounts.get(id) ?? 0
              ),
            ]
          : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return deleteManyResultFactory(ids, deleted, inUse)
  },

  // Complète sans rien défaire : une zone qui existe (même supprimée) n'est ni recréée, ni modifiée.
  async seedDefaults(file) {
    const zones = unwrap(zonesValidator.validateSeedFile(file)).map(
      writeDataFactory
    )
    const missing = seedRowsFactory(
      zones,
      await ZonesReadRepositoriesImpl.findAllNames()
    )
    if (missing.length === 0) return []
    const rows = await ZonesWriteRepositoriesImpl.createMany(missing)
    return rows.map(zoneFactory)
  },
}
