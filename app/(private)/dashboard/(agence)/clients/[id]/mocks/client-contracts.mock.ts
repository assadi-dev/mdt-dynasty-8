import type { z } from "zod"

import { toPaginated } from "@/core/params"
import {
  listTransactionsSchema,
  type Transaction,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"
import { ValidationError } from "@/lib/errors"

import {
  mockTypeId,
  PropertyOptionsMock,
} from "../../../../(entreprise)/properties/mocks/property-options.mock"
import { ClientsMock } from "../../mocks/clients.mock"
import type { ContractMode, ListClientContractsDto } from "../types/contract"

// Données fictives pour travailler sans base et pour les tests : le même résultat que
// `GET /api/v1/client/[id]/transactions` (une page de `Transaction`), avec la même validation de la query.
// Ce dossier n'est importé que par `services/client-contracts.api.ts`. Le nombre de contrats d'un client est
// son `contractCount` (celui de sa carte dans la liste), pour que la fiche et la liste disent la même chose ;
// le reste se déduit de son numéro, sans hasard : la fiche est la même à chaque ouverture. Les premiers
// contrats du premier client reprennent la maquette (Appart Moyen, Villa Solaire, Duplex Riverside). Les types
// de bien sont ceux du mock des options d'un bien (`mockTypeId`), pour que le menu et les cartes concordent.

// [nom du bien, rang du type de bien dans `PropertyOptionsMock`]
const PROPERTIES: [name: string, typeIndex: number][] = [
  ["Appart Moyen - Appart Moyen Vide", 0], // Appartement
  ["Villa Solaire - Suite Ouest", 5], // Prestige Sud
  ["Duplex Riverside", 0], // Appartement
  ["Loft Central - Étage 3", 3], // Entrepot
  ["Appart Haut - Vue Mer", 0], // Appartement
  ["Villa des Pins", 7], // Maisons Grapeseed
  ["Loft Industriel - Dock 4", 3], // Entrepot
  ["Duplex Vinewood", 6], // Prestige Nord
]
const SELLERS: [firstName: string, lastName: string][] = [
  ["Yetzin", "Solis"],
  ["Marco", "Dinapoli"],
  ["Owen", "Blake"],
  ["Priya", "Shah"],
]
const STATUSES: TransactionStatus[] = [
  "ongoing",
  "terminated",
  "investigation",
  "ongoing",
  "missing",
  "deceased",
]
const AMOUNTS = [40, 85, 62, 310, 120, 95, 150, 275]
// Un contrat sur quatre est une vente : un client de trois contrats ou moins n'a que des locations.
const SALE_EVERY = 4

const TRANSACTION_TYPES: Record<
  ContractMode,
  { id: string; name: string; value: number }
> = {
  rental: { id: "mock-transaction-type-rental", name: "Location LS", value: 0 },
  sale: { id: "mock-transaction-type-sale", name: "Ventes LS", value: 0 },
}

const modeOf = (index: number): ContractMode =>
  index % SALE_EVERY === SALE_EVERY - 1 ? "sale" : "rental"

// Le numéro d'un client fictif (`mock-client-007` → 7) ; 1 si l'id n'en a pas.
const clientNumber = (clientId: string) =>
  Number(/(\d+)$/.exec(clientId)?.[1] ?? 1)

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

async function typeNames() {
  const { items } = await PropertyOptionsMock.listTypes({ pageSize: 100 })
  return new Map(items.map((type) => [type.id, type.name]))
}

// Un contrat et l'identifiant du type de son bien : `Transaction` ne rend que le nom du type, mais le filtre
// de l'API porte sur l'identifiant.
type MockContract = { transaction: Transaction; typeId: string }

function contractsOf(
  client: Transaction["client"],
  count: number,
  names: Map<string, string>
): MockContract[] {
  const n = clientNumber(client.id)
  return Array.from({ length: count }, (_, i) => {
    const at = n - 1 + i
    const [propertyName, typeIndex] = PROPERTIES[at % PROPERTIES.length]
    const [firstName, lastName] = SELLERS[at % SELLERS.length]
    const commercialMode = modeOf(i)
    const transactionType = TRANSACTION_TYPES[commercialMode]
    const amount = AMOUNTS[at % AMOUNTS.length]
    // 19-09-2026 à 02:18 pour le premier contrat du premier client, puis de plus en plus loin.
    const createdAt = new Date(
      2026,
      8,
      19 - (n - 1) * 2 - i * 37,
      2 + (at % 12),
      18
    )
    const typeId = mockTypeId(typeIndex)
    const transaction: Transaction = {
      id: `${client.id}-contract-${i + 1}`,
      client,
      property: {
        id: `mock-property-${String((at % PROPERTIES.length) + 1).padStart(3, "0")}`,
        name: propertyName,
        category: "Appartement",
        type: names.get(typeId) ?? "",
      },
      seller: {
        id: `mock-employee-${(at % SELLERS.length) + 1}`,
        firstName,
        lastName,
      },
      zone: null,
      transactionTypeId: transactionType.id,
      commercialMode,
      status: STATUSES[at % STATUSES.length],
      keyCount: 1 + (at % 3),
      keyNumber: String(1000 + ((n * 977 + i * 1531) % 9000)),
      invoiceNumber:
        i % 2 === 0
          ? null
          : `INV-${String(100 + n * 31 + i * 7).padStart(4, "0")}`,
      basePrice: amount,
      margin: {
        name: transactionType.name,
        value: transactionType.value,
        operator: "increase",
      },
      taxes: [],
      total: amount,
      createdAt,
      updatedAt: createdAt,
    }
    return { transaction, typeId }
  })
}

// Sans accent ni casse : « Étage » se retrouve par « etage ».
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export const ClientContractsMock = {
  // Les contrats du client (d'un mode, d'un type de bien et d'un statut, ou de tous), filtrés par la
  // recherche (le bien, le vendeur, la clé, la facture), triés par date de création (du plus récent au plus
  // ancien par défaut) puis paginés. Un client inconnu du mock (un client créé sur l'API réelle) n'a aucun
  // contrat : une page vide, comme l'API.
  async list(clientId: string, query: ListClientContractsDto = {}) {
    const params = unwrap(
      listTransactionsSchema.safeParse({ ...query, clientId })
    )
    const record = await ClientsMock.get(clientId).catch(() => null)
    const direction = params.orderDirection === "asc" ? 1 : -1
    const words = normalize(params.search).split(/\s+/).filter(Boolean)

    const matching = record
      ? contractsOf(
          {
            id: record.id,
            firstName: record.firstName,
            lastName: record.lastName,
            phone: record.phone || null,
          },
          record.contractCount ?? 0,
          await typeNames()
        )
          .filter(
            ({ transaction }) =>
              (params.commercialMode === undefined ||
                transaction.commercialMode === params.commercialMode) &&
              (params.statuses === undefined ||
                params.statuses.includes(transaction.status))
          )
          .filter(
            ({ typeId }) =>
              params.propertyTypeId === undefined ||
              typeId === params.propertyTypeId
          )
          .map(({ transaction }) => transaction)
          .filter((contract) => {
            const haystack = normalize(
              [
                contract.property.name,
                contract.seller.firstName,
                contract.seller.lastName,
                contract.keyNumber,
                contract.invoiceNumber ?? "",
              ].join(" ")
            )
            return words.every((word) => haystack.includes(word))
          })
          // `id` départage les ex æquo, comme côté SQL.
          .sort(
            (a, b) =>
              direction * (a.createdAt.getTime() - b.createdAt.getTime()) ||
              a.id.localeCompare(b.id)
          )
      : []

    const start = (params.page - 1) * params.pageSize
    return toPaginated(
      matching.slice(start, start + params.pageSize),
      matching.length,
      params
    )
  },
}
