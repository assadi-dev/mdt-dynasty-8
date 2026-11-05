import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { PropertyCategoriesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import type {
  ManyPropertyCategoriesResult,
  PropertyCategory,
} from "./dto/schema"
import { propertyCategoriesValidator } from "./dto/validator"
import type { PropertyCategoriesServices } from "./entities/services"
import { PropertyCategoriesReadRepositoriesImpl } from "./repositories/read"
import { PropertyCategoriesWriteRepositoriesImpl } from "./repositories/write"

const PROPERTY_CATEGORY_NOT_FOUND = "Catégorie de bien introuvable."
const PROPERTY_CATEGORY_NAME_TAKEN = "Une catégorie de bien porte déjà ce nom."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function propertyCategoryFactory(
  row: PropertyCategoriesSqlInfer
): PropertyCategory {
  return {
    id: row.id,
    name: row.name,
    isVisible: row.isVisible,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Un id absent des catégories traitées n'existe pas ou est supprimé : c'est le seul échec
// possible pour l'instant (une règle comme « catégorie utilisée par un bien » ajoutera ses
// raisons ici). Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  processed: Set<string>
): ManyPropertyCategoriesResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: PROPERTY_CATEGORY_NOT_FOUND })),
  }
}

// Le nom doit être libre, ou être celui de la catégorie modifiée (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await PropertyCategoriesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(PROPERTY_CATEGORY_NAME_TAKEN)
  }
}

export const PropertyCategoriesServicesImpl: PropertyCategoriesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("property-category:read")
    const row = await PropertyCategoriesReadRepositoriesImpl.findById(
      unwrap(propertyCategoriesValidator.validateId(id))
    )
    if (!row) throw new NotFound(PROPERTY_CATEGORY_NOT_FOUND)
    return propertyCategoryFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("property-category:read")
    const params = unwrap(propertyCategoriesValidator.validateList(query))
    const { rows, total } =
      await PropertyCategoriesReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(propertyCategoryFactory), total, params)
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("property-category:create")
    const data = unwrap(propertyCategoriesValidator.validateCreate(dto))
    await assertNameAvailable(data.name)
    const row = await PropertyCategoriesWriteRepositoriesImpl.create(data)
    return propertyCategoryFactory(row)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("property-category:update")
    const categoryId = unwrap(propertyCategoriesValidator.validateId(id))
    const data = unwrap(propertyCategoriesValidator.validateUpdate(dto))
    if (data.name !== undefined)
      await assertNameAvailable(data.name, categoryId)
    const row = await PropertyCategoriesWriteRepositoriesImpl.update(
      categoryId,
      data
    )
    if (!row) throw new NotFound(PROPERTY_CATEGORY_NOT_FOUND)
    return propertyCategoryFactory(row)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("property-category:delete")
    const categoryId = unwrap(propertyCategoriesValidator.validateId(id))
    if (!(await PropertyCategoriesWriteRepositoriesImpl.delete(categoryId))) {
      throw new NotFound(PROPERTY_CATEGORY_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("property-category:delete")
    const { ids } = unwrap(propertyCategoriesValidator.validateDeleteMany(dto))
    const deleted = new Set(
      await PropertyCategoriesWriteRepositoriesImpl.deleteMany(ids)
    )
    return manyResultFactory(ids, deleted)
  },

  async setVisibilityMany(dto) {
    await AccountsServicesImpl.requirePermission("property-category:update")
    const { ids, isVisible } = unwrap(
      propertyCategoriesValidator.validateSetVisibilityMany(dto)
    )
    const updated = new Set(
      await PropertyCategoriesWriteRepositoriesImpl.updateManyVisibility(
        ids,
        isVisible
      )
    )
    return manyResultFactory(ids, updated)
  },
}
