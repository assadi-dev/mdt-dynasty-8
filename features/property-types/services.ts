import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type {
  PropertyTypesSqlInfer,
  PropertyTypesSqlInsert,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { auditSafely } from "@/lib/audit-safely"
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

// Les types du fichier d'amorçage qu'il reste à créer : ni un nom déjà en base (`knownNames`, supprimés compris),
// ni un doublon du fichier (casse ignorée, le premier gagne) — l'index unique sur `lower(name)` ferait échouer
// toute l'insertion.
function seedRowsFactory(
  types: { name: string; isVisible: boolean }[],
  knownNames: string[]
): PropertyTypesSqlInsert[] {
  const seen = new Set(knownNames.map((name) => name.toLowerCase()))
  return types.filter(({ name }) => {
    const key = name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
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

// ---- Journal d'audit (types de biens, `decisions/historique-des-actions.md`, catégorie « paramètres ») ---------------------------------------

// Un type de bien tel que le journal le compare : son nom et sa visibilité.
const auditSourceFactory = (
  row: Pick<PropertyTypesSqlInfer, "name" | "isVisible">
) => ({
  name: row.name,
  isVisible: row.isVisible,
})

// L'événement du journal : le nom figé, et l'ancien nom (en cas de renommage) cherchable.
function auditEventFactory(
  authorId: string | null,
  action:
    "property-type.created" | "property-type.updated" | "property-type.deleted",
  row: Pick<PropertyTypesSqlInfer, "id" | "name">,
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
    const rows = await PropertyTypesReadRepositoriesImpl.findByIds(ids)
    return new Map(rows.map((row) => [row.id, row]))
  })
}

// `property-type.updated` : ce qui a changé entre l'avant et l'après. `null` quand rien ne change ou que l'avant n'a pas pu être lu.
function updatedEvent(
  authorId: string | null,
  before: PropertyTypesSqlInfer | undefined,
  after: PropertyTypesSqlInfer
) {
  if (!before) return null
  const changes = AuditServicesImpl.changes(
    "property-type",
    auditSourceFactory(before),
    auditSourceFactory(after)
  )
  return changes.length === 0
    ? null
    : auditEventFactory(
        authorId,
        "property-type.updated",
        after,
        { changes },
        before.name
      )
}

// `property-type.deleted` : l'instantané.
function deletedEvent(authorId: string | null, row: PropertyTypesSqlInfer) {
  return auditEventFactory(authorId, "property-type.deleted", row, {
    snapshot: AuditServicesImpl.values(
      "property-type",
      auditSourceFactory(row)
    ),
  })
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
    const user = await AccountsServicesImpl.requirePermission(
      "property-type:create"
    )
    const data = unwrap(propertyTypesValidator.validateCreate(dto))
    await assertNameAvailable(data.name)
    const row = await PropertyTypesWriteRepositoriesImpl.create(data)
    const event = await auditSafely(() =>
      auditEventFactory(authorOf(user), "property-type.created", row, {
        input: AuditServicesImpl.values(
          "property-type",
          auditSourceFactory(row)
        ),
      })
    )
    if (event) await AuditServicesImpl.record(event)
    return propertyTypeFactory(row)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-type:update"
    )
    const typeId = unwrap(propertyTypesValidator.validateId(id))
    const data = unwrap(propertyTypesValidator.validateUpdate(dto))
    if (data.name !== undefined) await assertNameAvailable(data.name, typeId)
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await readForAudit([typeId])
    const row = await PropertyTypesWriteRepositoriesImpl.update(typeId, data)
    if (!row) throw new NotFound(PROPERTY_TYPE_NOT_FOUND)
    // Rien n'est écrit quand rien ne change (mêmes valeurs renvoyées).
    const event = await auditSafely(() =>
      updatedEvent(authorOf(user), before?.get(typeId), row)
    )
    if (event) await AuditServicesImpl.record(event)
    return propertyTypeFactory(row)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-type:delete"
    )
    const typeId = unwrap(propertyTypesValidator.validateId(id))
    const before = await readForAudit([typeId])
    if (!(await PropertyTypesWriteRepositoriesImpl.delete(typeId))) {
      throw new NotFound(PROPERTY_TYPE_NOT_FOUND)
    }
    const event = await auditSafely(() => {
      const row = before?.get(typeId)
      return row ? deletedEvent(authorOf(user), row) : null
    })
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "property-type:delete"
    )
    const { ids } = unwrap(propertyTypesValidator.validateDeleteMany(dto))
    const before = await readForAudit(ids)
    const deleted = new Set(
      await PropertyTypesWriteRepositoriesImpl.deleteMany(ids)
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
      "property-type:update"
    )
    const { ids, isVisible } = unwrap(
      propertyTypesValidator.validateSetVisibilityMany(dto)
    )
    const before = await readForAudit(ids)
    const updated = new Set(
      await PropertyTypesWriteRepositoriesImpl.updateManyVisibility(
        ids,
        isVisible
      )
    )
    // Une ligne `property-type.updated` par élément dont la visibilité change réellement (un élément déjà dans cet état n'en a pas), en un lot.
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

  // Complète sans rien défaire : un type qui existe (même supprimé) n'est ni recréé, ni modifié, ni rendu visible.
  async seedDefaults(file) {
    const types = unwrap(propertyTypesValidator.validateSeedFile(file))
    const missing = seedRowsFactory(
      types,
      await PropertyTypesReadRepositoriesImpl.findAllNames()
    )
    if (missing.length === 0) return []
    const rows = await PropertyTypesWriteRepositoriesImpl.createMany(missing)
    return rows.map(propertyTypeFactory)
  },
}
