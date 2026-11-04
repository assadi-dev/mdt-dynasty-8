import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { TaxesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import {
  isTaxValueValid,
  TAX_PERCENT_TOO_HIGH,
  type DeleteManyTaxesResult,
  type Tax,
} from "./dto/schema"
import { taxesValidator } from "./dto/validator"
import type { TaxesSqlUpdate } from "./entities/repository"
import type { TaxesServices } from "./entities/services"
import { TaxesReadRepositoriesImpl } from "./repositories/read"
import { TaxesWriteRepositoriesImpl } from "./repositories/write"

const TAX_NOT_FOUND = "Taxe introuvable."
const TAX_NAME_TAKEN = "Une taxe porte déjà ce nom."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function taxFactory(row: TaxesSqlInfer): Tax {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    value: row.value,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Une description vide (ou faite d'espaces) est une description absente : la base ne garde que du
// texte ou `null`. Un champ non envoyé reste non envoyé (modification partielle).
function writeDataFactory<T extends TaxesSqlUpdate>(data: T): T {
  if (data.description === undefined) return data
  return { ...data, description: data.description?.trim() || null }
}

// Un id absent des taxes traitées n'existe pas ou est supprimé : c'est le seul échec possible pour
// l'instant (une règle comme « taxe utilisée par une transaction » ajoutera ses raisons ici). Les
// deux listes gardent l'ordre de la demande.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>
): DeleteManyTaxesResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({ id, reason: TAX_NOT_FOUND })),
  }
}

// Le nom doit être libre, ou être celui de la taxe modifiée (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await TaxesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(TAX_NAME_TAKEN)
  }
}

export const TaxesServicesImpl: TaxesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("tax:read")
    const row = await TaxesReadRepositoriesImpl.findById(
      unwrap(taxesValidator.validateId(id))
    )
    if (!row) throw new NotFound(TAX_NOT_FOUND)
    return taxFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("tax:read")
    const params = unwrap(taxesValidator.validateList(query))
    const { rows, total } = await TaxesReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(taxFactory), total, params)
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("tax:create")
    const data = writeDataFactory(unwrap(taxesValidator.validateCreate(dto)))
    await assertNameAvailable(data.name)
    const row = await TaxesWriteRepositoriesImpl.create(data)
    return taxFactory(row)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("tax:update")
    const taxId = unwrap(taxesValidator.validateId(id))
    const data = writeDataFactory(unwrap(taxesValidator.validateUpdate(dto)))
    if (data.name !== undefined) await assertNameAvailable(data.name, taxId)
    // Changer le type seul, ou la valeur seule, doit rester cohérent avec ce qui est enregistré : un
    // pourcentage ne dépasse pas 100, un montant fixe de 500 $ ne peut pas devenir « 500 % ».
    if (data.type !== undefined || data.value !== undefined) {
      const current = await TaxesReadRepositoriesImpl.findById(taxId)
      if (!current) throw new NotFound(TAX_NOT_FOUND)
      if (
        !isTaxValueValid(data.type ?? current.type, data.value ?? current.value)
      ) {
        throw new BadRequest(TAX_PERCENT_TOO_HIGH)
      }
    }
    const row = await TaxesWriteRepositoriesImpl.update(taxId, data)
    if (!row) throw new NotFound(TAX_NOT_FOUND)
    return taxFactory(row)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("tax:delete")
    const taxId = unwrap(taxesValidator.validateId(id))
    if (!(await TaxesWriteRepositoriesImpl.delete(taxId))) {
      throw new NotFound(TAX_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("tax:delete")
    const { ids } = unwrap(taxesValidator.validateDeleteMany(dto))
    const deleted = new Set(await TaxesWriteRepositoriesImpl.deleteMany(ids))
    return deleteManyResultFactory(ids, deleted)
  },
}
