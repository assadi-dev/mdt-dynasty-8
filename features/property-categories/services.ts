import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type {
  PropertyCategoriesSqlInfer,
  PropertyCategoriesSqlInsert,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { auditSafely } from "@/lib/audit-safely"
import { ValidationError } from "@/lib/errors"

import type {
  ManyPropertyCategoriesResult,
  PropertyCategory,
  PublicPropertyCategory,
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

// La projection publique d'une catégorie : de quoi remplir un filtre, rien d'autre.
function publicPropertyCategoryFactory(
  row: PropertyCategoriesSqlInfer
): PublicPropertyCategory {
  return { id: row.id, name: row.name }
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

// Les catégories du fichier d'amorçage qu'il reste à créer : ni un nom déjà en base (`knownNames`, supprimées
// comprises), ni un doublon du fichier (casse ignorée, la première gagne) — l'index unique sur `lower(name)` ferait
// échouer toute l'insertion.
function seedRowsFactory(
  categories: { name: string; isVisible: boolean }[],
  knownNames: string[]
): PropertyCategoriesSqlInsert[] {
  const seen = new Set(knownNames.map((name) => name.toLowerCase()))
  return categories.filter(({ name }) => {
    const key = name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// ---- Journal d'audit (catégories de biens, `decisions/historique-des-actions.md`, catégorie « paramètres ») ---------------------------------------

// Une catégorie de bien tel que le journal le compare : son nom et sa visibilité.
const auditSourceFactory = (
  row: Pick<PropertyCategoriesSqlInfer, "name" | "isVisible">
) => ({
  name: row.name,
  isVisible: row.isVisible,
})

// L'événement du journal : le nom figé, et l'ancien nom (en cas de renommage) cherchable.
function auditEventFactory(
  authorId: string | null,
  action:
    | "property-category.created"
    | "property-category.updated"
    | "property-category.deleted",
  row: Pick<PropertyCategoriesSqlInfer, "id" | "name">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: row.id,
    targetLabel: row.name,
    searchTerms: formerName && formerName !== row.name ? [formerName] : [],
    data,
  }
}

// L'auteur : la fiche de l'employé qui agit (`null` pour un compte sans fiche).
const authorOf = (user: { employeeId?: string | null }) =>
  user.employeeId ?? null

// Les lignes lues **avant** une écriture (une suppression ne les relit plus ; un changement de visibilité les a changées), par id.
async function readForAudit(ids: string[]) {
  return auditSafely(async () => {
    const rows = await PropertyCategoriesReadRepositoriesImpl.findByIds(ids)
    return new Map(rows.map((row) => [row.id, row]))
  })
}

// `property-category.updated` : ce qui a changé entre l'avant et l'après. `null` quand rien ne change ou que l'avant n'a pas pu être lu.
function updatedEvent(
  authorId: string | null,
  before: PropertyCategoriesSqlInfer | undefined,
  after: PropertyCategoriesSqlInfer
) {
  if (!before) return null
  const changes = AuditServicesImpl.changes(
    "property-category",
    auditSourceFactory(before),
    auditSourceFactory(after)
  )
  return changes.length === 0
    ? null
    : auditEventFactory(
        authorId,
        "property-category.updated",
        after,
        { changes },
        before.name
      )
}

// `property-category.deleted` : l'instantané.
function deletedEvent(
  authorId: string | null,
  row: PropertyCategoriesSqlInfer
) {
  return auditEventFactory(authorId, "property-category.deleted", row, {
    snapshot: AuditServicesImpl.values(
      "property-category",
      auditSourceFactory(row)
    ),
  })
}

// Le nom doit être libre, ou être celui de la catégorie modifiée (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await PropertyCategoriesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(PROPERTY_CATEGORY_NAME_TAKEN)
  }
}

export const PropertyCategoriesServicesImpl: PropertyCategoriesServices = {
  // Publique : aucune session ni permission (le catalogue est ouvert à tout visiteur). Seules les catégories visibles
  // sortent d'ici, et sous leur projection publique : une catégorie masquée dans le back-office ne se devine pas.
  async visible() {
    const rows = await PropertyCategoriesReadRepositoriesImpl.findVisible()
    return rows.map(publicPropertyCategoryFactory)
  },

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
    const user = await AccountsServicesImpl.requirePermission(
      "property-category:create"
    )
    const data = unwrap(propertyCategoriesValidator.validateCreate(dto))
    await assertNameAvailable(data.name)
    const row = await PropertyCategoriesWriteRepositoriesImpl.create(data)
    const event = await auditSafely(() =>
      auditEventFactory(authorOf(user), "property-category.created", row, {
        input: AuditServicesImpl.values(
          "property-category",
          auditSourceFactory(row)
        ),
      })
    )
    if (event) await AuditServicesImpl.record(event)
    return propertyCategoryFactory(row)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-category:update"
    )
    const categoryId = unwrap(propertyCategoriesValidator.validateId(id))
    const data = unwrap(propertyCategoriesValidator.validateUpdate(dto))
    if (data.name !== undefined)
      await assertNameAvailable(data.name, categoryId)
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await readForAudit([categoryId])
    const row = await PropertyCategoriesWriteRepositoriesImpl.update(
      categoryId,
      data
    )
    if (!row) throw new NotFound(PROPERTY_CATEGORY_NOT_FOUND)
    // Rien n'est écrit quand rien ne change (mêmes valeurs renvoyées).
    const event = await auditSafely(() =>
      updatedEvent(authorOf(user), before?.get(categoryId), row)
    )
    if (event) await AuditServicesImpl.record(event)
    return propertyCategoryFactory(row)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-category:delete"
    )
    const categoryId = unwrap(propertyCategoriesValidator.validateId(id))
    const before = await readForAudit([categoryId])
    if (!(await PropertyCategoriesWriteRepositoriesImpl.delete(categoryId))) {
      throw new NotFound(PROPERTY_CATEGORY_NOT_FOUND)
    }
    const event = await auditSafely(() => {
      const row = before?.get(categoryId)
      return row ? deletedEvent(authorOf(user), row) : null
    })
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-category:delete"
    )
    const { ids } = unwrap(propertyCategoriesValidator.validateDeleteMany(dto))
    const before = await readForAudit(ids)
    const deleted = new Set(
      await PropertyCategoriesWriteRepositoriesImpl.deleteMany(ids)
    )
    // Une ligne par élément réellement supprimé, en un lot (`batchId`), dans l'ordre de la demande.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.get(id)
        return deleted.has(id) && row ? [deletedEvent(authorOf(user), row)] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return manyResultFactory(ids, deleted)
  },

  async setVisibilityMany(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-category:update"
    )
    const { ids, isVisible } = unwrap(
      propertyCategoriesValidator.validateSetVisibilityMany(dto)
    )
    const before = await readForAudit(ids)
    const updated = new Set(
      await PropertyCategoriesWriteRepositoriesImpl.updateManyVisibility(
        ids,
        isVisible
      )
    )
    // Une ligne `property-category.updated` par élément dont la visibilité change réellement (un élément déjà dans cet état n'en a pas), en un lot.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.get(id)
        if (!updated.has(id) || !row) return []
        const event = updatedEvent(authorOf(user), row, { ...row, isVisible })
        return event ? [event] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return manyResultFactory(ids, updated)
  },

  // Complète sans rien défaire : une catégorie qui existe (même supprimée) n'est ni recréée, ni modifiée, ni rendue
  // visible.
  async seedDefaults(file) {
    const categories = unwrap(
      propertyCategoriesValidator.validateSeedFile(file)
    )
    const missing = seedRowsFactory(
      categories,
      await PropertyCategoriesReadRepositoriesImpl.findAllNames()
    )
    if (missing.length === 0) return []
    const rows =
      await PropertyCategoriesWriteRepositoriesImpl.createMany(missing)
    return rows.map(propertyCategoryFactory)
  },
}
