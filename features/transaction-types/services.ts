import type { z } from "zod"

import { Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type {
  TransactionTypesSqlInfer,
  TransactionTypesSqlInsert,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import { auditSafely } from "@/lib/audit-safely"
import { ValidationError } from "@/lib/errors"

import type { ManyTransactionTypesResult, TransactionType } from "./dto/schema"
import { transactionTypesValidator } from "./dto/validator"
import type { TransactionTypeRow } from "./entities/repository"
import type { TransactionTypesServices } from "./entities/services"
import { TransactionTypesReadRepositoriesImpl } from "./repositories/read"
import { TransactionTypesWriteRepositoriesImpl } from "./repositories/write"

const TRANSACTION_TYPE_NOT_FOUND = "Type de transaction introuvable."
const TRANSACTION_TYPE_NAME_TAKEN = "Un type de transaction porte déjà ce nom."

// Types créés au premier remplissage de la table (`pnpm db:seed`), dans l'ordre de la V1.
// Blaine County : une réduction de 20 % (le coefficient 0.8 de la V1). Les autres types sont des augmentations,
// dont le pourcentage est à renseigner, `0` en attendant (modifier le type par l'API, ou ici avant le premier seed).
// Le mode de commercialisation suit le nom : « Location … » → `rental`, « Ventes … » → `sale`.
const DEFAULT_TRANSACTION_TYPES = [
  {
    name: "Location LS",
    value: 0,
    operator: "increase",
    commercialMode: "rental",
  },
  { name: "Ventes LS", value: 0, operator: "increase", commercialMode: "sale" },
  {
    name: "Location Las Venturas",
    value: 0,
    operator: "increase",
    commercialMode: "rental",
  },
  {
    name: "Ventes Las Venturas",
    value: 0,
    operator: "increase",
    commercialMode: "sale",
  },
  {
    name: "Location Blaine County",
    value: 20,
    operator: "decrease",
    commercialMode: "rental",
  },
  {
    name: "Ventes Blaine County",
    value: 20,
    operator: "decrease",
    commercialMode: "sale",
  },
] as const satisfies readonly TransactionTypesSqlInsert[]

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Le secteur n'est rendu que si la jointure l'a trouvé : une marge dont la zone a disparu (supprimée) n'a
// plus de secteur à montrer.
function transactionTypeFactory(row: TransactionTypeRow): TransactionType {
  return {
    id: row.id,
    name: row.name,
    value: row.value,
    operator: row.operator,
    commercialMode: row.commercialMode,
    zone:
      row.zoneId && row.zoneName
        ? { id: row.zoneId, name: row.zoneName }
        : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Un secteur vide (ou fait d'espaces) est l'absence de secteur : la base ne garde qu'un identifiant ou `null`,
// comme la description d'une zone. Un champ non envoyé reste non envoyé (modification partielle).
function writeDataFactory<T extends { zoneId?: string | null }>(data: T): T {
  if (data.zoneId === undefined) return data
  return { ...data, zoneId: data.zoneId?.trim() || null }
}

// La ligne qu'une écriture vient de renvoyer n'a pas le nom du secteur : on la relit (avec la jointure)
// seulement si elle en a un.
async function withZoneName(
  row: TransactionTypesSqlInfer
): Promise<TransactionTypeRow> {
  if (!row.zoneId) return { ...row, zoneName: null }
  return (
    (await TransactionTypesReadRepositoriesImpl.findById(row.id)) ?? {
      ...row,
      zoneName: null,
    }
  )
}

// La table n'a pas de `position` : l'ordre de création est l'ordre d'affichage de la V1. Une
// seule requête donnerait la même date à toutes les lignes ; on les décale donc d'une
// milliseconde, dans l'ordre de la liste.
function defaultsFactory(): TransactionTypesSqlInsert[] {
  const start = Date.now()
  return DEFAULT_TRANSACTION_TYPES.map((type, index) => ({
    ...type,
    createdAt: new Date(start + index),
  }))
}

// Un id absent des types traités n'existe pas ou est supprimé : c'est le seul échec possible
// pour l'instant (une règle comme « type utilisé par une transaction » ajoutera ses raisons
// ici). Les deux listes gardent l'ordre de la demande. Même résultat pour la suppression et pour
// l'affectation à un secteur.
function manyResultFactory(
  ids: string[],
  processed: Set<string>
): ManyTransactionTypesResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: TRANSACTION_TYPE_NOT_FOUND })),
  }
}

// Le secteur choisi doit exister (NotFound, « Zone introuvable. »). Passer par `ZonesServicesImpl` demande
// aussi `zone:read`, comme pour l'affectation d'un employé. Sans secteur (`null`, absent), rien à vérifier. Rend le secteur
// (son nom sert au journal d'audit), `null` sans secteur.
async function assertZoneExists(zoneId: string | null | undefined) {
  return zoneId ? await ZonesServicesImpl.getById(zoneId) : null
}

// ---- Journal d'audit des marges (`decisions/historique-des-actions.md`, catégorie « paramètres ») ----------------------------------

// Une marge telle que le journal la compare : son secteur est une référence figée `{ id, label }` (le nom du secteur).
function auditSourceFactory(row: TransactionTypeRow) {
  return {
    name: row.name,
    value: row.value,
    operator: row.operator,
    commercialMode: row.commercialMode,
    zoneId: row.zoneId
      ? { id: row.zoneId, label: row.zoneName ?? row.zoneId }
      : null,
  }
}

// L'événement du journal d'une marge : son nom figé ; l'ancien nom (en cas de renommage) et le nom de son secteur sont cherchables.
function transactionTypeEventFactory(
  authorId: string | null,
  action:
    | "transaction-type.created"
    | "transaction-type.updated"
    | "transaction-type.deleted",
  row: Pick<TransactionTypeRow, "id" | "name" | "zoneName">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: row.id,
    targetLabel: row.name,
    searchTerms: [
      formerName && formerName !== row.name ? formerName : null,
      row.zoneName,
    ].filter((term): term is string => Boolean(term)),
    data,
  }
}

// L'auteur : la fiche de l'employé qui agit (`null` pour un compte sans fiche).
const authorOf = (user: { employeeId?: string | null }) =>
  user.employeeId ?? null

// Les marges lues **avant** une écriture (ensuite, une suppression ne les relit plus ; une affectation les a changées), par id.
async function readForAudit(ids: string[]) {
  return auditSafely(async () => {
    const rows = await TransactionTypesReadRepositoriesImpl.findByIds(ids)
    return new Map(rows.map((row) => [row.id, row]))
  })
}

// `transaction-type.updated` : ce qui a changé entre l'avant et l'après. `null` quand rien ne change ou que l'avant n'a pas pu être lu.
function updatedEvent(
  authorId: string | null,
  before: TransactionTypeRow | undefined,
  after: TransactionTypeRow
) {
  if (!before) return null
  const changes = AuditServicesImpl.changes(
    "transaction-type",
    auditSourceFactory(before),
    auditSourceFactory(after)
  )
  return changes.length === 0
    ? null
    : transactionTypeEventFactory(
        authorId,
        "transaction-type.updated",
        after,
        { changes },
        before.name
      )
}

// `transaction-type.deleted` : l'instantané de la marge supprimée.
function deletedEvent(authorId: string | null, row: TransactionTypeRow) {
  return transactionTypeEventFactory(
    authorId,
    "transaction-type.deleted",
    row,
    {
      snapshot: AuditServicesImpl.values(
        "transaction-type",
        auditSourceFactory(row)
      ),
    }
  )
}

// Le nom doit être libre, ou être celui du type modifié (`exceptId`).
async function assertNameAvailable(name: string, exceptId?: string) {
  const existing = await TransactionTypesReadRepositoriesImpl.findByName(name)
  if (existing && existing.id !== exceptId) {
    throw new Conflict(TRANSACTION_TYPE_NAME_TAKEN)
  }
}

export const TransactionTypesServicesImpl: TransactionTypesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("transaction-type:read")
    const row = await TransactionTypesReadRepositoriesImpl.findById(
      unwrap(transactionTypesValidator.validateId(id))
    )
    if (!row) throw new NotFound(TRANSACTION_TYPE_NOT_FOUND)
    return transactionTypeFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("transaction-type:read")
    const params = unwrap(transactionTypesValidator.validateList(query))
    const { rows, total } =
      await TransactionTypesReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(transactionTypeFactory), total, params)
  },

  async create(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "transaction-type:create"
    )
    const data = writeDataFactory(
      unwrap(transactionTypesValidator.validateCreate(dto))
    )
    await assertNameAvailable(data.name)
    await assertZoneExists(data.zoneId)
    const row = await TransactionTypesWriteRepositoriesImpl.create(data)
    const created = await withZoneName(row)
    const event = await auditSafely(() =>
      transactionTypeEventFactory(
        authorOf(user),
        "transaction-type.created",
        created,
        {
          input: AuditServicesImpl.values(
            "transaction-type",
            auditSourceFactory(created)
          ),
        }
      )
    )
    if (event) await AuditServicesImpl.record(event)
    return transactionTypeFactory(created)
  },

  async update(id, dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "transaction-type:update"
    )
    const typeId = unwrap(transactionTypesValidator.validateId(id))
    const data = writeDataFactory(
      unwrap(transactionTypesValidator.validateUpdate(dto))
    )
    if (data.name !== undefined) await assertNameAvailable(data.name, typeId)
    await assertZoneExists(data.zoneId)
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await readForAudit([typeId])
    const row = await TransactionTypesWriteRepositoriesImpl.update(typeId, data)
    if (!row) throw new NotFound(TRANSACTION_TYPE_NOT_FOUND)
    const updated = await withZoneName(row)
    // Rien n'est écrit quand rien ne change (mêmes valeurs renvoyées).
    const event = await auditSafely(() =>
      updatedEvent(authorOf(user), before?.get(typeId), updated)
    )
    if (event) await AuditServicesImpl.record(event)
    return transactionTypeFactory(updated)
  },

  async delete(id) {
    const user = await AccountsServicesImpl.requirePermission(
      "transaction-type:delete"
    )
    const typeId = unwrap(transactionTypesValidator.validateId(id))
    const before = await readForAudit([typeId])
    if (!(await TransactionTypesWriteRepositoriesImpl.delete(typeId))) {
      throw new NotFound(TRANSACTION_TYPE_NOT_FOUND)
    }
    const event = await auditSafely(() => {
      const row = before?.get(typeId)
      return row ? deletedEvent(authorOf(user), row) : null
    })
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "transaction-type:delete"
    )
    const { ids } = unwrap(transactionTypesValidator.validateDeleteMany(dto))
    const before = await readForAudit(ids)
    const deleted = new Set(
      await TransactionTypesWriteRepositoriesImpl.deleteMany(ids)
    )
    // Une ligne par marge réellement supprimée, en un lot (`batchId`), dans l'ordre de la demande.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.get(id)
        return deleted.has(id) && row ? [deletedEvent(authorOf(user), row)] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return manyResultFactory(ids, deleted)
  },

  async setZoneMany(dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "transaction-type:update"
    )
    const { ids, zoneId } = writeDataFactory(
      unwrap(transactionTypesValidator.validateSetZoneMany(dto))
    )
    const zone = await assertZoneExists(zoneId)
    const before = await readForAudit(ids)
    const updated = new Set(
      await TransactionTypesWriteRepositoriesImpl.updateManyZone(ids, zoneId)
    )
    // Une ligne `transaction-type.updated` par marge dont le secteur a réellement changé (une marge déjà dans ce secteur n'en a pas),
    // en un lot : le secteur est le seul champ qui bouge.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const row = before?.get(id)
        if (!updated.has(id) || !row) return []
        const event = updatedEvent(authorOf(user), row, {
          ...row,
          zoneId: zone?.id ?? null,
          zoneName: zone?.name ?? null,
        })
        return event ? [event] : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)
    return manyResultFactory(ids, updated)
  },

  // Premier remplissage seulement : une fois la table remplie, les administrateurs en sont
  // maîtres (renommer, corriger une valeur, supprimer un type) et le seed ne le défait jamais.
  async seedDefaults() {
    if (await TransactionTypesReadRepositoriesImpl.hasAny()) return []
    const rows =
      await TransactionTypesWriteRepositoriesImpl.createMany(defaultsFactory())
    // Les types de départ n'ont pas de secteur.
    return rows.map((row) => transactionTypeFactory({ ...row, zoneName: null }))
  },
}
