import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { ZonesSqlInfer, ZonesSqlInsert } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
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
    await AccountsServicesImpl.requirePermission("zone:create")
    const data = writeDataFactory(unwrap(zonesValidator.validateCreate(dto)))
    await assertNameAvailable(data.name)
    const row = await ZonesWriteRepositoriesImpl.create(data)
    return zoneFactory(row)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("zone:update")
    const zoneId = unwrap(zonesValidator.validateId(id))
    const data = writeDataFactory(unwrap(zonesValidator.validateUpdate(dto)))
    if (data.name !== undefined) await assertNameAvailable(data.name, zoneId)
    const row = await ZonesWriteRepositoriesImpl.update(zoneId, data)
    if (!row) throw new NotFound(ZONE_NOT_FOUND)
    return zoneFactory(row)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("zone:delete")
    const zoneId = unwrap(zonesValidator.validateId(id))
    // Une marge qui a la zone pour secteur la retient : on refuse (Conflict) plutôt que de lui retirer son
    // secteur en silence.
    const inUse = await ZonesReadRepositoriesImpl.countTransactionTypes([
      zoneId,
    ])
    if (inUse.has(zoneId)) {
      throw new Conflict(zoneInUseReason(inUse.get(zoneId) ?? 0))
    }
    if (!(await ZonesWriteRepositoriesImpl.delete(zoneId))) {
      throw new NotFound(ZONE_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("zone:delete")
    const { ids } = unwrap(zonesValidator.validateDeleteMany(dto))
    const inUse = await ZonesReadRepositoriesImpl.countTransactionTypes(ids)
    // Les zones retenues par une marge ne sont pas envoyées à la suppression : elles sont en `fail`.
    const deletable = ids.filter((id) => !inUse.has(id))
    const deleted = new Set(
      deletable.length > 0
        ? await ZonesWriteRepositoriesImpl.deleteMany(deletable)
        : []
    )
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
