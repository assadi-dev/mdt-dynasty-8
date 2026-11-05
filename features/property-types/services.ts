import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type {
  PropertyTypesSqlInfer,
  PropertyTypesSqlInsert,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import type {
  ManyPropertyTypesResult,
  PropertyType,
  PublicPropertyType,
} from "./dto/schema"
import { propertyTypesValidator } from "./dto/validator"
import type { PropertyTypesServices } from "./entities/services"
import { PropertyTypesReadRepositoriesImpl } from "./repositories/read"
import { PropertyTypesWriteRepositoriesImpl } from "./repositories/write"

const PROPERTY_TYPE_NOT_FOUND = "Type de bien introuvable."
const PROPERTY_TYPE_NAME_TAKEN = "Un type de bien porte déjà ce nom."

// Types créés au premier remplissage de la table (`pnpm db:seed`), dans l'ordre de la V1 (la table ne porte plus
// d'ordre d'affichage : il est géré ailleurs). Orthographe de l'application V1.
const DEFAULT_PROPERTY_TYPES = [
  "Appartement",
  "Garage",
  "Décorations Proposées",
  "Entrepot",
  "Sous sol",
  "Prestige Sud",
  "Prestige Nord",
  "Maisons Grapeseed",
  "Maisons Ouvertes Sud",
  "Bureau",
] as const

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function propertyTypeFactory(row: PropertyTypesSqlInfer): PropertyType {
  return {
    id: row.id,
    name: row.name,
    isVisible: row.isVisible,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// La projection publique d'un type : de quoi remplir un filtre, rien d'autre.
function publicPropertyTypeFactory(
  row: PropertyTypesSqlInfer
): PublicPropertyType {
  return { id: row.id, name: row.name }
}

function defaultsFactory(): PropertyTypesSqlInsert[] {
  return DEFAULT_PROPERTY_TYPES.map((name) => ({ name, isVisible: true }))
}

// Un id absent des types traités n'existe pas ou est supprimé : c'est le seul échec possible
// pour l'instant (une règle comme « type utilisé par un bien » ajoutera ses raisons ici).
// Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  processed: Set<string>
): ManyPropertyTypesResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: PROPERTY_TYPE_NOT_FOUND })),
  }
}

// Le nom doit être libre, ou être celui du type modifié (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await PropertyTypesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(PROPERTY_TYPE_NAME_TAKEN)
  }
}

export const PropertyTypesServicesImpl: PropertyTypesServices = {
  // Publique : aucune session ni permission (le catalogue est ouvert à tout visiteur). Seuls les types visibles
  // sortent d'ici, et sous leur projection publique : un type masqué dans le back-office ne se devine pas.
  async visible() {
    const rows = await PropertyTypesReadRepositoriesImpl.findVisible()
    return rows.map(publicPropertyTypeFactory)
  },

  async getById(id) {
    await AccountsServicesImpl.requirePermission("property-type:read")
    const row = await PropertyTypesReadRepositoriesImpl.findById(
      unwrap(propertyTypesValidator.validateId(id))
    )
    if (!row) throw new NotFound(PROPERTY_TYPE_NOT_FOUND)
    return propertyTypeFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("property-type:read")
    const params = unwrap(propertyTypesValidator.validateList(query))
    const { rows, total } =
      await PropertyTypesReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(propertyTypeFactory), total, params)
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("property-type:create")
    const data = unwrap(propertyTypesValidator.validateCreate(dto))
    await assertNameAvailable(data.name)
    const row = await PropertyTypesWriteRepositoriesImpl.create(data)
    return propertyTypeFactory(row)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("property-type:update")
    const typeId = unwrap(propertyTypesValidator.validateId(id))
    const data = unwrap(propertyTypesValidator.validateUpdate(dto))
    if (data.name !== undefined) await assertNameAvailable(data.name, typeId)
    const row = await PropertyTypesWriteRepositoriesImpl.update(typeId, data)
    if (!row) throw new NotFound(PROPERTY_TYPE_NOT_FOUND)
    return propertyTypeFactory(row)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("property-type:delete")
    const typeId = unwrap(propertyTypesValidator.validateId(id))
    if (!(await PropertyTypesWriteRepositoriesImpl.delete(typeId))) {
      throw new NotFound(PROPERTY_TYPE_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("property-type:delete")
    const { ids } = unwrap(propertyTypesValidator.validateDeleteMany(dto))
    const deleted = new Set(
      await PropertyTypesWriteRepositoriesImpl.deleteMany(ids)
    )
    return manyResultFactory(ids, deleted)
  },

  async setVisibilityMany(dto) {
    await AccountsServicesImpl.requirePermission("property-type:update")
    const { ids, isVisible } = unwrap(
      propertyTypesValidator.validateSetVisibilityMany(dto)
    )
    const updated = new Set(
      await PropertyTypesWriteRepositoriesImpl.updateManyVisibility(
        ids,
        isVisible
      )
    )
    return manyResultFactory(ids, updated)
  },

  // Premier remplissage seulement : une fois la table remplie, les administrateurs en sont
  // maîtres (renommer, masquer, supprimer un type) et le seed ne le défait jamais.
  async seedDefaults() {
    if (await PropertyTypesReadRepositoriesImpl.hasAny()) return []
    const rows =
      await PropertyTypesWriteRepositoriesImpl.createMany(defaultsFactory())
    return rows.map(propertyTypeFactory)
  },
}
