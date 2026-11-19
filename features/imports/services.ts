import type { z } from "zod"

import { BadRequest } from "@/core/http/http-errors"
import type {
  ClientsSqlInfer,
  ClientsSqlInsert,
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  TransactionsSqlInsert,
  TransactionTypesSqlInfer,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { CLIENT_NAME_MAX_LENGTH } from "@/features/clients/dto/schema"
import { PROPERTY_NAME_MAX_LENGTH } from "@/features/properties/dto/schema"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import {
  TRANSACTION_INVOICE_NUMBER_MAX_LENGTH,
  TRANSACTION_KEY_COUNT_MAX,
  TRANSACTION_KEY_NUMBER_MAX_LENGTH,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"
import { ValidationError } from "@/lib/errors"

import type {
  ImportTransaction,
  ImportTransactionResult,
  V1TransactionStatus,
} from "./dto/schema"
import { importsValidator } from "./dto/validator"
import type { ImportedReference, ImportedTracking } from "./entities/repository"
import type { ImportsServices } from "./entities/services"
import { ImportsReadRepositoriesImpl } from "./repositories/read"
import { ImportsWriteRepositoriesImpl } from "./repositories/write"

// La reprise des données de la V1 (cf. `decisions/reprise-des-biens-v1.md`) : aucune colonne ni table de
// correspondance, chaque lien se retrouve par l'identité de la fiche. Le service est le **seul** endroit qui connaît les
// règles V1 → V2.

const PROPERTY_NOT_IMPORTED =
  "importez d'abord les biens (ou ce bien de la V1 n'a pas été repris)"

// Un client de la V1 saisi dans un seul champ (« Pawnshop », « IRS ») est une entreprise : la V2 exige un prénom et un
// nom, le nom s'écrit donc après ce mot. « Entreprise Aéroport » ne le répète pas.
const COMPANY_FIRST_NAME = "Entreprise"
const COMPANY_PREFIX = /^entreprise\s+(.+)$/i

// Les statuts de la V1 → ceux de la V2 (mêmes issues ; seuls « cancelled », « disappearance » et « death » changent de nom).
const STATUSES: Record<V1TransactionStatus, TransactionStatus> = {
  ongoing: "ongoing",
  cancelled: "terminated",
  investigation: "investigation",
  disappearance: "missing",
  death: "deceased",
}

const ELLIPSIS = "…"
const KEY_NUMBER_UNKNOWN = "?"

const collapse = (value: string) => value.replace(/\s+/g, " ").trim()

// Un texte comparable : minuscules, sans accent ni ponctuation (« Saint-Clair » et « Saint Clair » se valent). Les
// fiches se distinguent par leur date de création, pas par la graphie de leur nom.
const comparable = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

// Coupe à `max` caractères, sur un mot, en finissant par « … » (la règle de l'export des biens).
function shorten(value: string, max: number) {
  const text = collapse(value)
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(" ")
  const base = lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut
  return `${base.replace(/[\s,;:.\-–·]+$/, "")}${ELLIPSIS}`
}

// Le nom du bien de la V2 : celui de la V1 et de sa variante, sans répéter ce que l'un dit déjà de l'autre
// (`composeName` de l'export des biens, dont les noms sont déjà en base).
function propertyNameFactory(name: string, variantName: string | null) {
  const base = collapse(name)
  const variant = collapse(variantName ?? "")
  if (variant === "") return shorten(base, PROPERTY_NAME_MAX_LENGTH)
  if (comparable(variant).includes(comparable(base))) {
    return shorten(variant, PROPERTY_NAME_MAX_LENGTH)
  }
  if (comparable(base).includes(comparable(variant))) {
    return shorten(base, PROPERTY_NAME_MAX_LENGTH)
  }
  return shorten(`${base} - ${variant}`, PROPERTY_NAME_MAX_LENGTH)
}

type ClientIdentity = { firstName: string; lastName: string; company: boolean }

// L'identité de la fiche du client : ses deux noms, ou celle d'une entreprise quand l'un manque. La même règle sert à
// retrouver la fiche et à la créer : relancée, la reprise retrouve celle qu'elle a créée.
function clientIdentityFactory(
  client: ImportTransaction["client"],
  warnings: string[]
): ClientIdentity {
  const first = collapse(client.firstName)
  const last = collapse(client.lastName)
  if (first && last) return { firstName: first, lastName: last, company: false }
  const name = first || last
  const prefixed = COMPANY_PREFIX.exec(name)
  const lastName = prefixed?.[1] ?? name
  if (lastName.length > CLIENT_NAME_MAX_LENGTH) {
    warnings.push(
      `nom du client tronqué à ${CLIENT_NAME_MAX_LENGTH} caractères`
    )
  }
  return {
    firstName: COMPANY_FIRST_NAME,
    lastName: shorten(lastName, CLIENT_NAME_MAX_LENGTH),
    company: true,
  }
}

// Parmi les fiches créées au même instant, celle qui porte ces noms. Deux fiches pour la même identité n'arrivent pas
// (vérifié sur les données de la V1) : si cela se produisait, la reprise refuse plutôt que de choisir au hasard.
function pickByNames<T extends { firstName: string; lastName: string }>(
  candidates: T[],
  firstName: string,
  lastName: string,
  label: string
): T | null {
  const found = candidates.filter(
    (candidate) =>
      comparable(candidate.firstName) === comparable(firstName) &&
      comparable(candidate.lastName) === comparable(lastName)
  )
  if (found.length > 1) {
    throw new BadRequest(`Plusieurs ${label} portent ce nom : reprise ambiguë.`)
  }
  return found[0] ?? null
}

type Priced = {
  basePrice: number
  total: number
  taxes: TransactionsSqlInsert["taxes"]
}

// Le prix : `selling_price` est le total final et `unit_price` le prix avant taxes (0 quand il n'y a pas de taxe) ; une
// taxe de la V1 est un **montant** en dollars, figé comme une taxe fixe. La V1 n'a pas de marge : la V2 en fige une à 0 %
// (le prix est celui saisi), sinon celle du type fausserait les totaux. Le total de la V1 est toujours gardé.
function priceFactory(dto: ImportTransaction, warnings: string[]): Priced {
  const taxes = dto.taxes.map(({ name, rate }) => ({
    name: collapse(name),
    type: "fixed" as const,
    value: rate,
  }))
  const basePrice = taxes.length > 0 ? dto.unitPrice : dto.sellingPrice
  const taxesTotal = taxes.reduce((sum, tax) => sum + tax.value, 0)
  if (taxes.length > 0 && basePrice + taxesTotal !== dto.sellingPrice) {
    warnings.push(
      `total de la V1 (${dto.sellingPrice} $) différent du prix (${basePrice} $) plus les taxes (${taxesTotal} $) : le total de la V1 est gardé`
    )
  }
  return { basePrice, total: dto.sellingPrice, taxes }
}

// Les clés : au moins une (contrainte de la base) et 99 au plus. Une quantité de 0, ou de plusieurs centaines (un numéro
// de clé saisi dans la quantité), devient 1 clé, signalée. Le numéro garde ce que la V1 a saisi (« ? », « X »).
function keysFactory(dto: ImportTransaction, warnings: string[]) {
  let keyCount = dto.keyQuantity
  if (keyCount < 1) {
    warnings.push(`${keyCount} clé dans la V1 : 1 clé reprise`)
    keyCount = 1
  } else if (keyCount > TRANSACTION_KEY_COUNT_MAX) {
    warnings.push(
      `${keyCount} clés dans la V1 (probablement un numéro de clé) : 1 clé reprise`
    )
    keyCount = 1
  }

  let keyNumber = collapse(dto.keyNumber)
  if (keyNumber === "") {
    warnings.push("numéro de clé vide dans la V1")
    keyNumber = KEY_NUMBER_UNKNOWN
  } else if (keyNumber.length > TRANSACTION_KEY_NUMBER_MAX_LENGTH) {
    warnings.push(
      `numéro de clé tronqué à ${TRANSACTION_KEY_NUMBER_MAX_LENGTH} caractères`
    )
    keyNumber = keyNumber.slice(0, TRANSACTION_KEY_NUMBER_MAX_LENGTH)
  }

  let invoiceNumber: string | null = collapse(dto.invoice ?? "") || null
  if (
    invoiceNumber &&
    invoiceNumber.length > TRANSACTION_INVOICE_NUMBER_MAX_LENGTH
  ) {
    warnings.push(
      `numéro de facture tronqué à ${TRANSACTION_INVOICE_NUMBER_MAX_LENGTH} caractères`
    )
    invoiceNumber = invoiceNumber.slice(
      0,
      TRANSACTION_INVOICE_NUMBER_MAX_LENGTH
    )
  }
  return { keyCount, keyNumber, invoiceNumber }
}

// La fiche archivée d'un vendeur supprimé de la V1 : son nom et son genre, rien d'autre (ni téléphone, ni IBAN, ni
// compte). Archivée à la date où la V1 l'a supprimé.
function archivedSellerFactory(
  seller: ImportTransaction["seller"],
  deletedAt: Date
): EmployeesSqlInsert {
  return {
    firstName: collapse(seller.firstName),
    lastName: collapse(seller.lastName),
    gender: seller.gender,
    createdAt: new Date(seller.createdAt),
    updatedAt: deletedAt,
    deletedAt,
  }
}

function companyClientFactory(
  identity: ClientIdentity,
  client: ImportTransaction["client"]
): ClientsSqlInsert {
  const createdAt = new Date(client.createdAt)
  return {
    firstName: identity.firstName,
    lastName: identity.lastName,
    gender: client.gender,
    createdAt,
    updatedAt: createdAt,
  }
}

// La ligne de suivi des revenus : la même que celle du peuplement des transactions déjà écrites. Un contrat en cours
// court jusqu'à maintenant ; un contrat terminé a pris fin à la dernière modification de la V1.
function trackingFactory(
  status: TransactionStatus,
  updatedAt: Date
): ImportedTracking {
  const now = status === "ongoing" ? new Date() : updatedAt
  return (transaction) =>
    TransactionStatsServicesImpl.trackingRow(transaction, null, now)
}

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

async function resolveClient(
  dto: ImportTransaction,
  warnings: string[]
): Promise<{
  reference: ImportedReference<ClientsSqlInsert>
  label: string
  created: boolean
}> {
  const identity = clientIdentityFactory(dto.client, warnings)
  const label = `${identity.firstName} ${identity.lastName}`
  const found = pickByNames<ClientsSqlInfer>(
    await ImportsReadRepositoriesImpl.findClientsCreatedAt(
      new Date(dto.client.createdAt)
    ),
    identity.firstName,
    identity.lastName,
    "clients"
  )
  if (found) return { reference: { id: found.id }, label, created: false }
  if (!identity.company) {
    throw new BadRequest(
      `Client « ${label} » introuvable : importez d'abord les clients.`
    )
  }
  return {
    reference: { create: companyClientFactory(identity, dto.client) },
    label,
    created: true,
  }
}

async function resolveSeller(dto: ImportTransaction) {
  const { seller } = dto
  const label = `${collapse(seller.firstName)} ${collapse(seller.lastName)}`
  const found = pickByNames<EmployeesSqlInfer>(
    await ImportsReadRepositoriesImpl.findEmployeesCreatedAt(
      new Date(seller.createdAt)
    ),
    seller.firstName,
    seller.lastName,
    "employés"
  )
  if (found) return { reference: { id: found.id } as const, created: false }
  if (seller.deletedAt === null) {
    throw new BadRequest(
      `Employé « ${label} » introuvable : importez d'abord les employés.`
    )
  }
  return {
    reference: {
      create: archivedSellerFactory(seller, new Date(seller.deletedAt)),
    } as const,
    created: true,
  }
}

async function resolveProperty(dto: ImportTransaction) {
  const name = propertyNameFactory(dto.property.name, dto.property.variantName)
  const candidates = (
    await ImportsReadRepositoriesImpl.findPropertiesCreatedAt(
      new Date(dto.property.createdAt)
    )
  ).filter((property) => comparable(property.name) === comparable(name))
  if (candidates.length > 1) {
    throw new BadRequest(
      `Plusieurs biens portent le nom « ${name} » : reprise ambiguë.`
    )
  }
  const property = candidates[0]
  if (!property) {
    throw new BadRequest(
      `Bien « ${name} » introuvable : ${PROPERTY_NOT_IMPORTED}.`
    )
  }
  return property
}

async function resolveType(service: string): Promise<TransactionTypesSqlInfer> {
  const types = await ImportsReadRepositoriesImpl.findTransactionTypes()
  const type = types.find(
    (candidate) => comparable(candidate.name) === comparable(service)
  )
  if (!type) {
    throw new BadRequest(
      `Type de transaction « ${service} » introuvable : ajoutez cette marge dans « Marges, taxes et secteurs ».`
    )
  }
  return type
}

export const ImportsServicesImpl: ImportsServices = {
  async transaction(dto) {
    await AccountsServicesImpl.requirePermission("import:run")
    const data = unwrap(importsValidator.validateTransaction(dto))
    const warnings: string[] = []

    const [client, seller, property, type] = await Promise.all([
      resolveClient(data, warnings),
      resolveSeller(data),
      resolveProperty(data),
      resolveType(data.service),
    ])

    const createdAt = new Date(data.createdAt)
    // La V1 ne date pas toujours une modification après la création : la base refuse l'inverse.
    const updatedAt = new Date(
      Math.max(createdAt.getTime(), new Date(data.updatedAt).getTime())
    )
    const status = STATUSES[data.status]

    // Les liens existent tous : cherche la transaction avant d'écrire, pour qu'une reprise relancée ne la double pas.
    if ("id" in client.reference && "id" in seller.reference) {
      const existing = await ImportsReadRepositoriesImpl.findTransaction({
        clientId: client.reference.id,
        propertyId: property.id,
        transactionTypeId: type.id,
        createdAt,
      })
      if (existing) {
        return {
          status: "existing",
          transactionId: existing.id,
          clientCreated: false,
          sellerCreated: false,
          warnings: [],
        }
      }
    }

    const price = priceFactory(data, warnings)
    const keys = keysFactory(data, warnings)

    if (data.dryRun) {
      return {
        status: "ready",
        transactionId: null,
        clientCreated: client.created,
        sellerCreated: seller.created,
        warnings,
      } satisfies ImportTransactionResult
    }

    const row = await ImportsWriteRepositoriesImpl.createTransaction({
      client: client.reference,
      seller: seller.reference,
      transaction: {
        propertyId: property.id,
        transactionTypeId: type.id,
        // Le mode est celui du type (la location ou la vente de la V2), jamais déduit du prix.
        commercialMode: type.commercialMode,
        status,
        keyCount: keys.keyCount,
        keyNumber: keys.keyNumber,
        invoiceNumber: keys.invoiceNumber,
        basePrice: price.basePrice,
        margin: { name: type.name, value: 0, operator: "increase" },
        taxes: price.taxes,
        total: price.total,
        createdAt,
        updatedAt,
      },
      track: trackingFactory(status, updatedAt),
    })
    return {
      status: "created",
      transactionId: row.id,
      clientCreated: client.created,
      sellerCreated: seller.created,
      warnings,
    }
  },
}
