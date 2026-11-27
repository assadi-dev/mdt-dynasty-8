import type { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { processedRows } from "@/core/processed-rows"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { ValidationError } from "@/lib/errors"
import { toFullName } from "@/lib/full-name"
import {
  basePriceFor,
  offersCommercialMode,
  priceBreakdown,
  type TransactionCommercialMode,
} from "@/lib/price-adjustment"

import {
  TRANSACTION_TAXES_MAX,
  type ManyTransactionsResult,
  type Transaction,
  type TransactionTax,
  type UpdateTransactionDto,
} from "./dto/schema"
import { transactionsValidator } from "./dto/validator"
import type {
  TrackingRow,
  TransactionRow,
  TransactionsSqlUpdate,
} from "./entities/repository"
import type { TransactionsServices } from "./entities/services"
import { TransactionsReadRepositoriesImpl } from "./repositories/read"
import { TransactionsWriteRepositoriesImpl } from "./repositories/write"

const TRANSACTION_NOT_FOUND = "Location ou vente introuvable."
const CLIENT_NOT_FOUND = "Client introuvable."
const PROPERTY_NOT_FOUND = "Bien introuvable."
const TRANSACTION_TYPE_NOT_FOUND = "Type de transaction introuvable."
const TAX_NOT_FOUND = "Taxe introuvable."
const PROPERTY_UNAVAILABLE = "Ce bien n'est pas disponible."
const NO_EMPLOYEE = "Aucune fiche employé n'est rattachée à ce compte."

// Le bien ne se commercialise pas comme le type le demande (un bien en location seule avec un type de
// vente, ou l'inverse).
const NOT_OFFERED: Record<TransactionCommercialMode, string> = {
  rental: "Ce bien n'est pas proposé à la location.",
  sale: "Ce bien n'est pas à vendre.",
}

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function transactionFactory({
  transaction: row,
  client,
  property,
  seller,
  zoneId,
  zoneName,
}: TransactionRow): Transaction {
  return {
    id: row.id,
    client,
    property,
    seller,
    transactionTypeId: row.transactionTypeId,
    zone: zoneId && zoneName ? { id: zoneId, name: zoneName } : null,
    commercialMode: row.commercialMode,
    status: row.status,
    keyCount: row.keyCount,
    keyNumber: row.keyNumber,
    invoiceNumber: row.invoiceNumber,
    basePrice: row.basePrice,
    margin: row.margin,
    // Les lignes d'avant les types de taxe n'ont pas de `type` : c'étaient des pourcentages.
    taxes: row.taxes.map(({ name, type, value }) => ({
      name,
      type: type ?? "percent",
      value,
    })),
    total: row.total,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Un identifiant inconnu dans le corps d'une requête est une erreur de saisie (400), pas une ressource
// introuvable (404). Passer par les services de ces features demande aussi leur permission de lecture
// (`client:read`, `property:read`, `transaction-type:read`, `tax:read`), comme `properties/` pour ses types.
async function loadReference<T>(load: () => Promise<T>, message: string) {
  try {
    return await load()
  } catch (error) {
    if (error instanceof NotFound) throw new BadRequest(message)
    throw error
  }
}

// La marge et les taxes copiées dans la transaction : ce que le type et la taxe valent au moment où on les choisit.
const marginFactory = ({ name, value, operator }: Transaction["margin"]) => ({
  name,
  value,
  operator,
})

const taxFactory = ({ name, type, value }: TransactionTax) => ({
  name,
  type,
  value,
})

const isSameTax = (left: TransactionTax, right: TransactionTax) =>
  left.name === right.name &&
  left.type === right.type &&
  left.value === right.value

// Les taxes figées qu'une correction garde, dans leur ordre d'origine. Chacune doit être sur la transaction : on
// ne choisit pas un taux. Deux taxes identiques se gardent une par une.
function keptTaxesFactory(
  recorded: TransactionTax[],
  kept: TransactionTax[]
): TransactionTax[] {
  const wanted = [...kept]
  const result = recorded.filter((tax) => {
    const index = wanted.findIndex((item) => isSameTax(item, tax))
    if (index === -1) return false
    wanted.splice(index, 1)
    return true
  })
  if (wanted.length > 0) throw new BadRequest(TAX_NOT_FOUND)
  return result
}

// La correction d'une transaction (client, bien, type, prix, taxes) : les seules colonnes à réécrire. Ce qui ne
// change pas garde sa copie (une marge ou une taxe modifiée depuis dans Marges et taxes n'y touche pas) ; ce qui
// est nouveau est relu et prend les valeurs d'aujourd'hui. Un champ renvoyé tel quel n'est pas une correction.
async function correctionFactory(
  before: Transaction,
  dto: UpdateTransactionDto
): Promise<TransactionsSqlUpdate> {
  const changed = (value: string | undefined, current: string) =>
    value === current ? undefined : value
  const clientId = changed(dto.clientId, before.client.id)
  const propertyId = changed(dto.propertyId, before.property.id)
  const typeId = changed(dto.transactionTypeId, before.transactionTypeId)
  const replacesTaxes = dto.taxIds !== undefined || dto.keptTaxes !== undefined
  const kept = replacesTaxes
    ? keptTaxesFactory(before.taxes, dto.keptTaxes ?? [])
    : before.taxes

  const [client, type, added] = await Promise.all([
    clientId
      ? loadReference(
          () => ClientsServicesImpl.getById(clientId),
          CLIENT_NOT_FOUND
        )
      : null,
    typeId
      ? loadReference(
          () => TransactionTypesServicesImpl.getById(typeId),
          TRANSACTION_TYPE_NOT_FOUND
        )
      : null,
    Promise.all(
      (dto.taxIds ?? []).map((taxId) =>
        loadReference(() => TaxesServicesImpl.getById(taxId), TAX_NOT_FOUND)
      )
    ),
  ])
  const margin = type ? marginFactory(type) : before.margin
  const commercialMode = type?.commercialMode ?? before.commercialMode

  // Le bien n'est relu que s'il change, ou si la transaction passe de la location à la vente (ou l'inverse) :
  // celle d'un bien devenu indisponible, ou qui a changé de mode depuis, reste corrigeable.
  const readId =
    propertyId ??
    (commercialMode === before.commercialMode ? undefined : before.property.id)
  const property = readId
    ? await loadReference(
        () => PropertiesServicesImpl.getById(readId),
        PROPERTY_NOT_FOUND
      )
    : null
  if (property) {
    if (propertyId && !property.isAvailable) {
      throw new BadRequest(PROPERTY_UNAVAILABLE)
    }
    if (!offersCommercialMode(property.commercialMode, commercialMode)) {
      throw new BadRequest(NOT_OFFERED[commercialMode])
    }
  }

  // Un autre bien ou un autre mode : l'ancien prix ne veut plus rien dire, on reprend celui du bien.
  const basePrice =
    dto.basePrice ??
    (property ? basePriceFor(property, commercialMode) : before.basePrice)
  const taxes = [...kept, ...added.map(taxFactory)]
  if (replacesTaxes && taxes.length > TRANSACTION_TAXES_MAX) {
    throw new BadRequest(`Pas plus de ${TRANSACTION_TAXES_MAX} taxes.`)
  }
  // Le total n'est recalculé que si le prix change : celui d'une transaction reprise reste le sien sinon.
  const isRepriced =
    basePrice !== before.basePrice ||
    margin.value !== before.margin.value ||
    margin.operator !== before.margin.operator ||
    taxes.length !== before.taxes.length ||
    taxes.some((tax, index) => !isSameTax(tax, before.taxes[index]))

  return {
    ...(client ? { clientId: client.id } : {}),
    ...(propertyId ? { propertyId } : {}),
    ...(type ? { transactionTypeId: type.id, commercialMode, margin } : {}),
    ...(isRepriced
      ? {
          basePrice,
          taxes,
          total: priceBreakdown(basePrice, margin, taxes).total,
        }
      : {}),
  }
}

// Un id absent des transactions traitées n'existe pas ou est supprimé : c'est le seul échec possible
// pour l'instant. Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  processed: Set<string>
): ManyTransactionsResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: TRANSACTION_NOT_FOUND })),
  }
}

// La ligne de suivi des statistiques est écrite avec la transaction, à l'instant de l'écriture : c'est lui qui
// date le début ou la fin d'un contrat (cf. `decisions/statistiques-revenus.md`). La suppression, elle, retire
// la ligne : pas de règle à passer.
function trackingFactory(): TrackingRow {
  const now = new Date()
  return (transaction, previous) =>
    TransactionStatsServicesImpl.trackingRow(transaction, previous, now)
}

// La location ou vente telle que le journal la lit (`AUDIT_FIELDS.transaction`) : les liens sont des références `{ id, label }` figées
// (le client « Prénom Nom », le bien, la marge par son nom), le prix, les taxes et le total ceux qui ont été figés à la création.
// On part de la forme que l'app lit (`Transaction`), dont les taxes d'avant les types de taxe sont déjà des pourcentages : l'avant et
// l'après se comparent à égalité.
function auditSourceFactory(transaction: Transaction) {
  return {
    clientId: {
      id: transaction.client.id,
      label: toFullName(transaction.client),
    },
    propertyId: {
      id: transaction.property.id,
      label: transaction.property.name,
    },
    transactionTypeId: {
      id: transaction.transactionTypeId,
      label: transaction.margin.name,
    },
    status: transaction.status,
    keyCount: transaction.keyCount,
    keyNumber: transaction.keyNumber,
    invoiceNumber: transaction.invoiceNumber,
    basePrice: transaction.basePrice,
    taxes: transaction.taxes,
    total: transaction.total,
  }
}

// L'événement du journal pour une location ou vente. **À l'ajout** (`transaction.created`), comme dans la maquette (« Vente conclue —
// Villa Vespucci Beach » puis « Client : Malick Drake ») : la cible figée est le **bien** (son nom) ; le client « Prénom Nom » est déjà
// dans la saisie (`input.clientId`), la liste le lit de là pour l'afficher sous le titre, et son nom est un terme de recherche, avec le
// numéro de clé et la facture. **À la modification et à la suppression**, la cible reste « Prénom Nom · Bien ».
// Une transaction n'a pas d'action propre à son mode : la catégorie (vente ou location) se lit sur `context.commercialMode`.
function auditEventFactory(
  authorId: string | null,
  action: "transaction.created" | "transaction.updated" | "transaction.deleted",
  transaction: Transaction,
  data: NonNullable<RecordAuditDto["data"]>
): RecordAuditDto {
  const client = toFullName(transaction.client)
  const created = action === "transaction.created"
  return {
    authorId,
    action,
    targetId: transaction.id,
    targetLabel: created
      ? transaction.property.name
      : `${client} · ${transaction.property.name}`,
    searchTerms: [
      created ? client : null,
      transaction.keyNumber,
      transaction.invoiceNumber,
    ].filter((term): term is string => Boolean(term)),
    data: { ...data, context: { commercialMode: transaction.commercialMode } },
  }
}

// La modification au journal : ce qui a changé, ancien et nouveau. `null` quand rien ne change (les mêmes valeurs
// renvoyées) : aucune ligne à écrire.
function updateEventFactory(
  authorId: string | null,
  before: Transaction,
  after: Transaction
) {
  const changes = AuditServicesImpl.changes(
    "transaction",
    auditSourceFactory(before),
    auditSourceFactory(after)
  )
  return changes.length > 0
    ? auditEventFactory(authorId, "transaction.updated", after, { changes })
    : null
}

// Relit la transaction avec ses liens (la ligne écrite n'a que des identifiants).
async function loadTransaction(id: string) {
  const row = await TransactionsReadRepositoriesImpl.findById(id)
  if (!row) throw new NotFound(TRANSACTION_NOT_FOUND)
  return transactionFactory(row)
}

export const TransactionsServicesImpl: TransactionsServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("transaction:read")
    return loadTransaction(unwrap(transactionsValidator.validateId(id)))
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("transaction:read")
    const params = unwrap(transactionsValidator.validateList(query))
    const { rows, total } =
      await TransactionsReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(transactionFactory), total, params)
  },

  async collectionsByClient(clientId, query = {}) {
    await AccountsServicesImpl.requirePermission("transaction:read")
    const id = unwrap(transactionsValidator.validateClientId(clientId))
    // `clientId` vient après la query : un `?clientId=` glissé dans la requête ne change pas de client.
    const params = unwrap(
      transactionsValidator.validateList({ ...query, clientId: id })
    )
    const { rows, total } =
      await TransactionsReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(transactionFactory), total, params)
  },

  async create(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("transaction:create")
    const data = unwrap(transactionsValidator.validateCreate(dto))
    // Le vendeur est la fiche de l'employé connecté, jamais une valeur du corps.
    if (!currentUser.employeeId) throw new NotFound(NO_EMPLOYEE)

    const [client, property, type, taxes] = await Promise.all([
      loadReference(
        () => ClientsServicesImpl.getById(data.clientId),
        CLIENT_NOT_FOUND
      ),
      loadReference(
        () => PropertiesServicesImpl.getById(data.propertyId),
        PROPERTY_NOT_FOUND
      ),
      loadReference(
        () => TransactionTypesServicesImpl.getById(data.transactionTypeId),
        TRANSACTION_TYPE_NOT_FOUND
      ),
      // Dans l'ordre des cases cochées : c'est l'ordre du récapitulatif.
      Promise.all(
        data.taxIds.map((taxId) =>
          loadReference(() => TaxesServicesImpl.getById(taxId), TAX_NOT_FOUND)
        )
      ),
    ])

    if (!property.isAvailable) throw new BadRequest(PROPERTY_UNAVAILABLE)
    if (!offersCommercialMode(property.commercialMode, type.commercialMode)) {
      throw new BadRequest(NOT_OFFERED[type.commercialMode])
    }

    // Le prix de base est celui du bien selon le mode du type, sauf prix négocié ; la marge et les taxes
    // sont copiées telles quelles ; le total est **recalculé** ici, jamais lu du corps.
    const basePrice =
      data.basePrice ?? basePriceFor(property, type.commercialMode)
    const margin = marginFactory(type)
    const taxesSnapshot = taxes.map(taxFactory)

    const row = await TransactionsWriteRepositoriesImpl.create(
      {
        clientId: client.id,
        propertyId: property.id,
        sellerId: currentUser.employeeId,
        transactionTypeId: type.id,
        commercialMode: type.commercialMode,
        status: data.status,
        keyCount: data.keyCount,
        keyNumber: data.keyNumber,
        invoiceNumber: data.invoiceNumber || null,
        basePrice,
        margin,
        taxes: taxesSnapshot,
        total: priceBreakdown(basePrice, margin, taxesSnapshot).total,
      },
      trackingFactory()
    )
    const created = await loadTransaction(row.id)
    await AuditServicesImpl.record(
      auditEventFactory(
        currentUser.employeeId,
        "transaction.created",
        created,
        {
          input: AuditServicesImpl.values(
            "transaction",
            auditSourceFactory(created)
          ),
        }
      )
    )
    return created
  },

  async update(id, dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("transaction:update")
    const transactionId = unwrap(transactionsValidator.validateId(id))
    const data = unwrap(transactionsValidator.validateUpdate(dto))
    // L'avant : la correction part de lui, et le journal écrit ce qui a changé, ancien et nouveau.
    const row = await TransactionsReadRepositoriesImpl.findById(transactionId)
    if (!row) throw new NotFound(TRANSACTION_NOT_FOUND)
    const before = transactionFactory(row)

    const correction = await correctionFactory(before, data)
    const { status, keyCount, keyNumber, invoiceNumber } = data
    const patch: TransactionsSqlUpdate = {
      ...correction,
      ...(status === undefined ? {} : { status }),
      ...(keyCount === undefined ? {} : { keyCount }),
      ...(keyNumber === undefined ? {} : { keyNumber }),
      // Une facture vide l'efface (`null`) ; l'omettre la laisse telle quelle.
      ...(invoiceNumber === undefined
        ? {}
        : { invoiceNumber: invoiceNumber || null }),
    }
    // Les valeurs envoyées sont déjà celles de la transaction : rien à écrire.
    if (Object.keys(patch).length === 0) return before
    // Le suivi bouge avec le statut (il commence ou termine le contrat) et avec la correction (il copie le prix et
    // les liens) ; les clés et la facture n'y changent rien.
    const tracked = status !== undefined || Object.keys(correction).length > 0
    const written = await TransactionsWriteRepositoriesImpl.update(
      transactionId,
      patch,
      tracked ? trackingFactory() : undefined
    )
    if (!written) throw new NotFound(TRANSACTION_NOT_FOUND)
    const updated = await loadTransaction(written.id)
    const event = updateEventFactory(currentUser.employeeId, before, updated)
    if (event) await AuditServicesImpl.record(event)
    return updated
  },

  async setStatusMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("transaction:update")
    const { ids, status } = unwrap(
      transactionsValidator.validateSetStatusMany(dto)
    )
    // L'avant : le journal écrit l'ancien et le nouveau statut de chaque transaction.
    const before = (await TransactionsReadRepositoriesImpl.findByIds(ids)).map(
      transactionFactory
    )
    const processed = new Set(
      await TransactionsWriteRepositoriesImpl.setStatusMany(
        ids,
        status,
        trackingFactory()
      )
    )
    // Une ligne par transaction dont le statut a vraiment changé ; elles partagent un lot (`recordMany`).
    await AuditServicesImpl.recordMany(
      processedRows(ids, before, processed).flatMap(
        (transaction) =>
          updateEventFactory(currentUser.employeeId, transaction, {
            ...transaction,
            status,
          }) ?? []
      )
    )
    return manyResultFactory(ids, processed)
  },

  async delete(id) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("transaction:delete")
    const transactionId = unwrap(transactionsValidator.validateId(id))
    // L'avant : le journal garde l'instantané de la transaction supprimée (de quoi la restaurer et la reconnaître).
    const before =
      await TransactionsReadRepositoriesImpl.findById(transactionId)
    if (!before) throw new NotFound(TRANSACTION_NOT_FOUND)
    if (!(await TransactionsWriteRepositoriesImpl.delete(transactionId))) {
      throw new NotFound(TRANSACTION_NOT_FOUND)
    }
    const deleted = transactionFactory(before)
    await AuditServicesImpl.record(
      auditEventFactory(
        currentUser.employeeId,
        "transaction.deleted",
        deleted,
        {
          snapshot: AuditServicesImpl.values(
            "transaction",
            auditSourceFactory(deleted)
          ),
        }
      )
    )
  },

  async deleteMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("transaction:delete")
    const { ids } = unwrap(transactionsValidator.validateDeleteMany(dto))
    const before = (await TransactionsReadRepositoriesImpl.findByIds(ids)).map(
      transactionFactory
    )
    const deleted = new Set(
      await TransactionsWriteRepositoriesImpl.deleteMany(ids)
    )
    // Une ligne par transaction réellement supprimée ; elles partagent un lot (`recordMany`).
    await AuditServicesImpl.recordMany(
      processedRows(ids, before, deleted).map((transaction) =>
        auditEventFactory(
          currentUser.employeeId,
          "transaction.deleted",
          transaction,
          {
            snapshot: AuditServicesImpl.values(
              "transaction",
              auditSourceFactory(transaction)
            ),
          }
        )
      )
    )
    return manyResultFactory(ids, deleted)
  },
}
