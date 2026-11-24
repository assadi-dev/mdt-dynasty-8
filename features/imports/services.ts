import type { z } from "zod"

import { BadRequest } from "@/core/http/http-errors"
import type {
  AuditLogsSqlInsert,
  ClientsSqlInfer,
  ClientsSqlInsert,
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  PropertiesSqlInfer,
  PropertiesSqlInsert,
  TransactionsSqlInsert,
  TransactionTypesSqlInfer,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { CLIENT_NAME_MAX_LENGTH } from "@/features/clients/dto/schema"
import {
  hasRentalPrice,
  hasSalePrice,
  PROPERTY_NAME_MAX_LENGTH,
} from "@/features/properties/dto/schema"
import type { PropertyPhoto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import {
  TRANSACTION_INVOICE_NUMBER_MAX_LENGTH,
  TRANSACTION_KEY_COUNT_MAX,
  TRANSACTION_KEY_NUMBER_MAX_LENGTH,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"
import { ValidationError } from "@/lib/errors"
import { toFullName } from "@/lib/full-name"
import { docToMarkdown, type TipTapDoc } from "@/lib/tiptap"

import type {
  ImportProperty,
  ImportPropertyResult,
  ImportTransaction,
  ImportTransactionResult,
  V1TransactionStatus,
} from "./dto/schema"
import { importsValidator } from "./dto/validator"
import type {
  ImportedJournal,
  ImportedReference,
  ImportedTracking,
} from "./entities/repository"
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

// La ligne du journal d'audit d'une transaction reprise : son **ajout** (`transaction.created`, « Vente ajoutée » ou « Location
// ajoutée » selon son mode), **de son vendeur** et **à sa date de création** (celle de la V1, pas celle de la reprise). Même forme que
// l'ajout dans l'application (`TransactionsServicesImpl.create`) : la cible figée est le bien, le client « Prénom Nom » est dans la
// saisie et dans les termes de recherche, avec le numéro de clé et la facture. Faite d'après la ligne **en base** : la même pour une
// transaction qui vient d'être écrite et pour une transaction déjà reprise (dont le vendeur est celui de la base).
function journalFactory(labels: {
  client: string
  property: string
}): ImportedJournal {
  return (transaction) =>
    AuditServicesImpl.row({
      authorId: transaction.sellerId,
      action: "transaction.created",
      targetId: transaction.id,
      targetLabel: labels.property,
      createdAt: transaction.createdAt,
      searchTerms: [
        labels.client,
        transaction.keyNumber,
        transaction.invoiceNumber,
      ].filter((term): term is string => Boolean(term)),
      data: {
        input: AuditServicesImpl.values("transaction", {
          clientId: { id: transaction.clientId, label: labels.client },
          propertyId: { id: transaction.propertyId, label: labels.property },
          transactionTypeId: {
            id: transaction.transactionTypeId,
            label: transaction.margin.name,
          },
          status: transaction.status,
          keyCount: transaction.keyCount,
          keyNumber: transaction.keyNumber,
          invoiceNumber: transaction.invoiceNumber,
          basePrice: transaction.basePrice,
          // Une taxe sans type est un pourcentage (lignes d'avant les types de taxe) : l'avant et l'après se comparent à égalité.
          taxes: transaction.taxes.map(({ name, type, value }) => ({
            name,
            type: type ?? "percent",
            value,
          })),
          total: transaction.total,
        }),
        context: { commercialMode: transaction.commercialMode },
      },
    })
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
  const found = pickByNames<ClientsSqlInfer>(
    await ImportsReadRepositoriesImpl.findClientsCreatedAt(
      new Date(dto.client.createdAt)
    ),
    identity.firstName,
    identity.lastName,
    "clients"
  )
  // Le nom du client tel qu'il est écrit en base : c'est lui que le journal fige.
  if (found) {
    return {
      reference: { id: found.id },
      label: toFullName(found),
      created: false,
    }
  }
  const label = toFullName(identity)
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

// ── Biens ────────────────────────────────────────────────────────────────────────────────────────────────────────────

// Une valeur comparable de deux documents TipTap (JSON de la base, JSON de l'export) : les clés triées, l'ordre d'écriture ne
// compte pas.
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`)
    return `{${entries.join(",")}}`
  }
  return JSON.stringify(value) ?? "null"
}

type PropertyValues = ImportProperty["property"]

// La ligne d'un bien nouveau : les valeurs de l'export, la catégorie résolue, la description **telle quelle** (document
// TipTap) et les dates de la V1.
function propertyInsertFactory(
  values: PropertyValues,
  categoryId: string,
  typeId: string | null
): PropertiesSqlInsert {
  return {
    name: values.name,
    tagline: values.tagline,
    description: values.description as TipTapDoc,
    categoryId,
    typeId,
    isFurnished: values.isFurnished,
    chestType: values.chestType,
    chestCapacity: values.chestCapacity,
    address: values.address,
    mapView: null,
    commercialMode: values.commercialMode,
    rentalPrice: values.rentalPrice,
    salePrice: values.salePrice,
    isOnline: values.isOnline,
    isAvailable: values.isAvailable,
    createdAt: new Date(values.createdAt),
    updatedAt: new Date(values.updatedAt),
  }
}

// Ce qui diffère entre un bien existant et l'export : seuls les champs de **contenu** (accroche, description, catégorie, type,
// meublé, coffre, adresse, mode et prix). `isOnline` et `isAvailable` sont des états de gestion que le back-office change après
// coup, les dates sont celles de la création : ni l'un ni l'autre n'est touché. Le type et l'adresse ne sont mis à jour que
// quand l'export en donne un (la V1 n'a pas de type, et beaucoup de biens n'y ont pas d'adresse : un « vide » ne retire rien).
function propertyChangesFactory(
  current: PropertiesSqlInfer,
  values: PropertyValues,
  categoryId: string,
  typeId: string | null
) {
  const next: Partial<PropertiesSqlInsert> = {
    tagline: values.tagline,
    description: values.description as TipTapDoc,
    categoryId,
    isFurnished: values.isFurnished,
    chestType: values.chestType,
    chestCapacity: values.chestCapacity,
    commercialMode: values.commercialMode,
    rentalPrice: values.rentalPrice,
    salePrice: values.salePrice,
  }
  if (typeId !== null) next.typeId = typeId
  if (values.address !== null) next.address = values.address

  const update: Partial<PropertiesSqlInsert> = {}
  const changes: string[] = []
  for (const [key, value] of Object.entries(next) as [
    keyof PropertiesSqlInsert,
    unknown,
  ][]) {
    if (stable(current[key as keyof PropertiesSqlInfer]) !== stable(value)) {
      changes.push(key)
      Object.assign(update, { [key]: value })
    }
  }
  return { changes, update }
}

// Le nom d'origine tel que l'envoi le garde (`UploadsServicesImpl` : sans dossier, sans espace au bord, borné à 255) : l'export et
// la base se comparent de la même façon, qu'un fichier soit passé par l'envoi ou non.
const photoNameFactory = (name: string) =>
  name.split(/[\\/]/).pop()?.trim().slice(0, 255) ?? ""

// Les photos de l'export sont-elles celles du bien ? Même nombre, même ordre, mêmes noms d'origine et mêmes tailles : un
// fichier ne se relit pas, et un média ne garde ni empreinte ni chemin d'origine.
function samePhotos(
  current: { originalName: string; size: number }[],
  photos: ImportProperty["photos"]
) {
  return (
    current.length === photos.length &&
    current.every(
      (photo, index) =>
        photoNameFactory(photo.originalName) ===
          photoNameFactory(photos[index]?.originalName ?? "") &&
        Number(photo.size) === photos[index]?.size
    )
  )
}

// Le bien qui porte ce nom. Plusieurs biens peuvent le porter (deux biens de la V1 au même nom) : la date de création de la V1
// les distingue ; sans correspondance, refus plutôt qu'un choix au hasard.
async function resolveExistingProperty(
  name: string,
  createdAt: Date
): Promise<PropertiesSqlInfer | null> {
  const candidates =
    await ImportsReadRepositoriesImpl.findPropertiesByName(name)
  if (candidates.length <= 1) return candidates[0] ?? null
  const sameDate = candidates.filter(
    (candidate) => candidate.createdAt.getTime() === createdAt.getTime()
  )
  if (sameDate.length === 1) return sameDate[0] ?? null
  throw new BadRequest(
    `Plusieurs biens portent le nom « ${name} » et aucun n'a la date de création de la V1 : mise à jour ambiguë.`
  )
}

async function resolveByName(
  load: () => Promise<{ id: string; name: string }[]>,
  name: string,
  message: string
) {
  const found = (await load()).find(
    (item) => comparable(item.name) === comparable(name)
  )
  if (!found) throw new BadRequest(message)
  return found.id
}

// ── Journal d'audit des biens ────────────────────────────────────────────────────────────────────────────────────────

// Les noms de la catégorie et du type du bien, figés dans la ligne du journal (`{ id, label }` : elle reste lisible après un
// renommage). Un nom introuvable laisse l'identifiant tenir lieu de libellé, comme à l'ajout dans l'application.
async function propertyLabels(
  property: Pick<PropertiesSqlInfer, "categoryId" | "typeId">
) {
  const [categories, types] = await Promise.all([
    ImportsReadRepositoriesImpl.findPropertyCategories(),
    ImportsReadRepositoriesImpl.findPropertyTypes(),
  ])
  const reference = (id: string, names: { id: string; name: string }[]) => ({
    id,
    label: names.find((item) => item.id === id)?.name ?? id,
  })
  return {
    category: reference(property.categoryId, categories),
    type: property.typeId ? reference(property.typeId, types) : null,
  }
}

// La ligne du journal d'audit d'un bien repris : son **ajout** (`property.created`, « Bien ajouté »), **de la session qui lance la
// reprise** (un bien n'a pas de vendeur : l'auteur est l'employé connecté, comme à l'ajout dans l'application) et **à la date de création
// du bien** (celle de la V1, pas celle de la reprise). Même forme que `PropertiesServicesImpl.create` : la cible figée est le nom du
// bien, son adresse est cherchable, la saisie porte les champs du catalogue d'audit. Faite d'après le bien **en base** et ses photos :
// la même pour un bien qui vient d'être écrit et pour un bien déjà repris.
function propertyJournalFactory(
  authorId: string | null,
  property: PropertiesSqlInfer,
  labels: Awaited<ReturnType<typeof propertyLabels>>,
  photos: PropertyPhoto[]
): AuditLogsSqlInsert {
  return AuditServicesImpl.row({
    authorId,
    action: "property.created",
    targetId: property.id,
    targetLabel: property.name,
    createdAt: property.createdAt,
    searchTerms: property.address ? [property.address] : [],
    data: {
      input: AuditServicesImpl.values("property", {
        name: property.name,
        typeId: labels.type,
        categoryId: labels.category,
        tagline: property.tagline,
        description: docToMarkdown(property.description),
        address: property.address,
        mapView: property.mapView,
        commercialMode: property.commercialMode,
        // Le prix d'un mode que le bien n'offre pas, et une capacité de coffre à 0, sont « rien » (comme à l'ajout dans l'application).
        rentalPrice: hasRentalPrice(property.commercialMode)
          ? property.rentalPrice
          : null,
        salePrice: hasSalePrice(property.commercialMode)
          ? property.salePrice
          : null,
        isFurnished: property.isFurnished,
        chestType: property.chestType,
        chestCapacity: property.chestCapacity || null,
        isOnline: property.isOnline,
        isAvailable: property.isAvailable,
        photos: photos.map(({ id, name }) => ({ id, name })),
      }),
    },
  })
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

    const journal = journalFactory({
      client: client.label,
      property: property.name,
    })

    // Les liens existent tous : cherche la transaction avant d'écrire, pour qu'une reprise relancée ne la double pas.
    if ("id" in client.reference && "id" in seller.reference) {
      const existing = await ImportsReadRepositoriesImpl.findTransaction({
        clientId: client.reference.id,
        propertyId: property.id,
        transactionTypeId: type.id,
        createdAt,
      })
      if (existing) {
        // La transaction n'est pas réécrite, mais sa ligne du journal est posée ou remise à jour : les transactions reprises avant le
        // journal n'en ont pas, et celles qui en ont une la retrouvent à jour (vendeur, date de création de la V1).
        return {
          status: "existing",
          transactionId: existing.id,
          clientCreated: false,
          sellerCreated: false,
          audit: data.dryRun
            ? null
            : await ImportsWriteRepositoriesImpl.upsertJournal(
                journal(existing)
              ),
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
        audit: null,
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
      journal,
    })
    return {
      status: "created",
      transactionId: row.id,
      clientCreated: client.created,
      sellerCreated: seller.created,
      // Une transaction qui vient d'être écrite n'a pas encore de ligne : celle-ci est écrite avec elle.
      audit: "created",
      warnings,
    }
  },

  async property(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("import:run")
    const data = unwrap(importsValidator.validateProperty(dto))
    const { property: values, photos, mediaIds, dryRun } = data
    const warnings: string[] = []

    // La ligne « Bien ajouté » du journal : posée si elle manque, réécrite sinon. L'auteur est la session (`null` pour un compte sans
    // fiche employé, comme partout dans le journal).
    const journal = async (row: PropertiesSqlInfer, list: PropertyPhoto[]) =>
      ImportsWriteRepositoriesImpl.upsertJournal(
        propertyJournalFactory(
          currentUser.employeeId ?? null,
          row,
          await propertyLabels(row),
          list
        )
      )

    const categoryId = await resolveByName(
      () => ImportsReadRepositoriesImpl.findPropertyCategories(),
      values.categoryName,
      `Catégorie « ${values.categoryName} » introuvable : lancez le seed des catégories (pnpm db:seed).`
    )
    const typeId = values.typeName
      ? await resolveByName(
          () => ImportsReadRepositoriesImpl.findPropertyTypes(),
          values.typeName,
          `Type de bien « ${values.typeName} » introuvable.`
        )
      : null
    const existing = await resolveExistingProperty(
      values.name,
      new Date(values.createdAt)
    )

    if (!existing) {
      const result: Omit<ImportPropertyResult, "status"> = {
        action: "create",
        propertyId: null,
        changes: [],
        photosChanged: true,
        audit: null,
        warnings,
      }
      if (dryRun) return { ...result, status: "ready" }
      if (!mediaIds) return { ...result, status: "photos-required" }
      const created = await ImportsWriteRepositoriesImpl.createProperty(
        propertyInsertFactory(values, categoryId, typeId)
      )
      let attached: PropertyPhoto[]
      try {
        // La première photo est la couverture ; un bien sans photo n'existe pas, il n'est pas gardé.
        attached = await PropertyPhotosServicesImpl.attach(created.id, {
          mediaIds,
        })
      } catch (error) {
        await ImportsWriteRepositoriesImpl.removeProperty(created.id)
        throw error
      }
      // Le journal, une fois le bien complet. S'il échoue, le bien reste : la relance le retrouve par son nom et pose sa ligne.
      return {
        ...result,
        status: "created",
        propertyId: created.id,
        audit: await journal(created, attached),
      }
    }

    // Un bien repris a la date de création de la V1. Un bien de même nom créé dans l'application (autre date) n'est pas un bien
    // repris : sa ligne « Bien ajouté » est la sienne, avec son vrai auteur, et la reprise n'y touche pas.
    const imported =
      existing.createdAt.getTime() === new Date(values.createdAt).getTime()

    const { changes, update } = propertyChangesFactory(
      existing,
      values,
      categoryId,
      typeId
    )
    const photosChanged = !samePhotos(
      await ImportsReadRepositoriesImpl.findPropertyPhotos(existing.id),
      photos
    )
    const result: Omit<ImportPropertyResult, "status"> = {
      action: changes.length > 0 || photosChanged ? "update" : "none",
      propertyId: existing.id,
      changes,
      photosChanged,
      audit: null,
      warnings,
    }
    if (!photosChanged && changes.length === 0) {
      // Le bien est à jour, mais sa ligne du journal peut manquer (les biens repris avant le journal n'en ont pas) : elle est posée.
      return {
        ...result,
        status: "unchanged",
        audit:
          imported && !dryRun
            ? await journal(
                existing,
                await PropertyPhotosServicesImpl.uncheckedList(existing.id)
              )
            : null,
      }
    }
    if (dryRun) return { ...result, status: "ready" }
    if (photosChanged && !mediaIds)
      return { ...result, status: "photos-required" }

    // Les photos d'abord : c'est ce qui peut refuser (média inconnu), et la même liste redonne la même liste.
    let replaced: PropertyPhoto[] | null = null
    if (photosChanged && mediaIds) {
      replaced = await PropertyPhotosServicesImpl.replace(existing.id, {
        mediaIds,
      })
    }
    if (changes.length > 0) {
      await ImportsWriteRepositoriesImpl.updateProperty(existing.id, update)
    }
    return {
      ...result,
      status: "updated",
      // Le bien tel qu'il est maintenant (ses champs mis à jour) : la saisie de la ligne se met à jour avec lui.
      audit: imported
        ? await journal(
            { ...existing, ...update } as PropertiesSqlInfer,
            replaced ??
              (await PropertyPhotosServicesImpl.uncheckedList(existing.id))
          )
        : null,
    }
  },
}
