import type { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { ValidationError } from "@/lib/errors"
import {
  basePriceFor,
  offersCommercialMode,
  priceBreakdown,
  type TransactionCommercialMode,
} from "@/lib/price-adjustment"

import type { DeleteManyTransactionsResult, Transaction } from "./dto/schema"
import { transactionsValidator } from "./dto/validator"
import type { TrackingRow, TransactionRow } from "./entities/repository"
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

// Un id absent des transactions traitées n'existe pas ou est supprimé : c'est le seul échec possible
// pour l'instant. Les deux listes gardent l'ordre de la demande.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>
): DeleteManyTransactionsResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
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
    const margin = {
      name: type.name,
      value: type.value,
      operator: type.operator,
    }
    const taxesSnapshot = taxes.map(({ name, type, value }) => ({
      name,
      type,
      value,
    }))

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
    return loadTransaction(row.id)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("transaction:update")
    const transactionId = unwrap(transactionsValidator.validateId(id))
    const { invoiceNumber, ...data } = unwrap(
      transactionsValidator.validateUpdate(dto)
    )
    // Une facture vide l'efface (`null`) ; l'omettre la laisse telle quelle. Seul un changement de statut
    // touche au suivi (il commence ou termine le contrat) : les clés et la facture n'y changent rien.
    const row = await TransactionsWriteRepositoriesImpl.update(
      transactionId,
      invoiceNumber === undefined
        ? data
        : { ...data, invoiceNumber: invoiceNumber || null },
      data.status === undefined ? undefined : trackingFactory()
    )
    if (!row) throw new NotFound(TRANSACTION_NOT_FOUND)
    return loadTransaction(row.id)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("transaction:delete")
    const transactionId = unwrap(transactionsValidator.validateId(id))
    if (!(await TransactionsWriteRepositoriesImpl.delete(transactionId))) {
      throw new NotFound(TRANSACTION_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("transaction:delete")
    const { ids } = unwrap(transactionsValidator.validateDeleteMany(dto))
    const deleted = new Set(
      await TransactionsWriteRepositoriesImpl.deleteMany(ids)
    )
    return deleteManyResultFactory(ids, deleted)
  },
}
