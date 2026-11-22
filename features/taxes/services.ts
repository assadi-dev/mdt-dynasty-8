import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { TaxesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { auditSafely } from "@/lib/audit-safely"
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

// ---- Journal d'audit des taxes (`decisions/historique-des-actions.md`, catégorie « paramètres ») -------------------------------------

// Une taxe telle que le journal la compare. La valeur s'écrit **selon le type** : un montant en dollars (`amount`) pour une taxe fixe, un
// taux (`rate`) pour un pourcentage, l'autre est vide — « 500 $ » et « 7 % » ne se mélangent pas, et changer le seul taux d'un
// pourcentage ne touche qu'un champ.
const auditSourceFactory = (
  tax: Pick<TaxesSqlInfer, "name" | "type" | "value" | "description">
) => ({
  name: tax.name,
  type: tax.type,
  amount: tax.type === "fixed" ? tax.value : null,
  rate: tax.type === "percent" ? tax.value : null,
  description: tax.description,
})

// L'événement du journal d'une taxe : son nom figé, et l'ancien nom (en cas de renommage) cherchable.
function taxEventFactory(
  authorId: string | null,
  action: "tax.created" | "tax.updated" | "tax.deleted",
  tax: Pick<TaxesSqlInfer, "id" | "name">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: tax.id,
    targetLabel: tax.name,
    searchTerms: formerName && formerName !== tax.name ? [formerName] : [],
    data,
  }
}

// L'auteur : la fiche de l'employé qui agit (`null` pour un compte sans fiche).
const authorOf = (user: { employeeId?: string | null }) =>
  user.employeeId ?? null

// `tax.deleted` : l'instantané de la taxe supprimée.
function deletedEvent(authorId: string | null, row: TaxesSqlInfer) {
  return taxEventFactory(authorId, "tax.deleted", row, {
    snapshot: AuditServicesImpl.values("tax", auditSourceFactory(row)),
  })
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
    const user = await AccountsServicesImpl.requirePermission("tax:create")
    const data = writeDataFactory(unwrap(taxesValidator.validateCreate(dto)))
    await assertNameAvailable(data.name)
    const row = await TaxesWriteRepositoriesImpl.create(data)
    const event = await auditSafely(() =>
      taxEventFactory(authorOf(user), "tax.created", row, {
        input: AuditServicesImpl.values("tax", auditSourceFactory(row)),
      })
    )
    if (event) await AuditServicesImpl.record(event)
    return taxFactory(row)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission("tax:update")
    const taxId = unwrap(taxesValidator.validateId(id))
    const data = writeDataFactory(unwrap(taxesValidator.validateUpdate(dto)))
    if (data.name !== undefined) await assertNameAvailable(data.name, taxId)
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await auditSafely(() =>
      TaxesReadRepositoriesImpl.findById(taxId)
    )
    // Changer le type seul, ou la valeur seule, doit rester cohérent avec ce qui est enregistré : un
    // pourcentage ne dépasse pas 100, un montant fixe de 500 $ ne peut pas devenir « 500 % ».
    if (data.type !== undefined || data.value !== undefined) {
      const current =
        before ?? (await TaxesReadRepositoriesImpl.findById(taxId))
      if (!current) throw new NotFound(TAX_NOT_FOUND)
      if (
        !isTaxValueValid(data.type ?? current.type, data.value ?? current.value)
      ) {
        throw new BadRequest(TAX_PERCENT_TOO_HIGH)
      }
    }
    const row = await TaxesWriteRepositoriesImpl.update(taxId, data)
    if (!row) throw new NotFound(TAX_NOT_FOUND)
    // Rien n'est écrit quand rien ne change (mêmes valeurs renvoyées).
    const event = await auditSafely(() => {
      if (!before) return null
      const changes = AuditServicesImpl.changes(
        "tax",
        auditSourceFactory(before),
        auditSourceFactory(row)
      )
      return changes.length === 0
        ? null
        : taxEventFactory(
            authorOf(user),
            "tax.updated",
            row,
            { changes },
            before.name
          )
    })
    if (event) await AuditServicesImpl.record(event)
    return taxFactory(row)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission("tax:delete")
    const taxId = unwrap(taxesValidator.validateId(id))
    const before = await auditSafely(() =>
      TaxesReadRepositoriesImpl.findById(taxId)
    )
    if (!(await TaxesWriteRepositoriesImpl.delete(taxId))) {
      throw new NotFound(TAX_NOT_FOUND)
    }
    const event = await auditSafely(() =>
      before ? deletedEvent(authorOf(user), before) : null
    )
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission("tax:delete")
    const { ids } = unwrap(taxesValidator.validateDeleteMany(dto))
    const before = await auditSafely(async () => {
      const rows = await TaxesReadRepositoriesImpl.findByIds(ids)
      return new Map(rows.map((row) => [row.id, row]))
    })
    const deleted = new Set(await TaxesWriteRepositoriesImpl.deleteMany(ids))
    // Une ligne par taxe réellement supprimée, en un lot (`batchId`), dans l'ordre de la demande.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.get(id)
        return deleted.has(id) && row ? [deletedEvent(authorOf(user), row)] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return deleteManyResultFactory(ids, deleted)
  },
}
