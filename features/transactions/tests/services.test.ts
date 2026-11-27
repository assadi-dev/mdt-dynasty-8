// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import type { TransactionsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { TransactionRow } from "../entities/repository"
import { TransactionsReadRepositoriesImpl } from "../repositories/read"
import { TransactionsWriteRepositoriesImpl } from "../repositories/write"
import { TransactionsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
// Le journal : l'écriture est une simulation, mais `changes` et `values` sont les vraies fonctions pures, pour que ces tests
// vérifient aussi ce que le journal écrirait.
vi.mock("@/features/audit/services", async () => {
  const diff = await vi.importActual<
    typeof import("@/features/audit/entities/audit-diff")
  >("@/features/audit/entities/audit-diff")
  return {
    AuditServicesImpl: {
      record: vi.fn(),
      recordMany: vi.fn(),
      changes: diff.auditChanges,
      values: diff.auditValues,
    },
  }
})
vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/transaction-stats/services", () => ({
  TransactionStatsServicesImpl: { trackingRow: vi.fn() },
}))
vi.mock("@/features/transaction-types/services", () => ({
  TransactionTypesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/taxes/services", () => ({
  TaxesServicesImpl: { getById: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  TransactionsReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findPage: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  TransactionsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    setStatusMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const clients = vi.mocked(ClientsServicesImpl)
const properties = vi.mocked(PropertiesServicesImpl)
const stats = vi.mocked(TransactionStatsServicesImpl)
const types = vi.mocked(TransactionTypesServicesImpl)
const taxes = vi.mocked(TaxesServicesImpl)
const read = vi.mocked(TransactionsReadRepositoriesImpl)
const write = vi.mocked(TransactionsWriteRepositoriesImpl)

const createdAt = new Date("2026-10-06T00:48:00Z")
const updatedAt = new Date("2026-10-06T01:00:00Z")

const savedRow: TransactionsSqlInfer = {
  id: "sale-id",
  clientId: "client-id",
  propertyId: "property-id",
  sellerId: "employee-id",
  transactionTypeId: "type-id",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 60,
  margin: { name: "Location LS", value: 10, operator: "increase" },
  // Une ligne d'avant les types de taxe : pas de `type`, c'était un pourcentage.
  taxes: [{ name: "Taxe de vente", value: 7 }],
  total: 71,
  createdAt,
  updatedAt,
  deletedAt: null,
}

const row: TransactionRow = {
  transaction: savedRow,
  client: {
    id: "client-id",
    firstName: "Mitch",
    lastName: "Crown",
    phone: "555-5959",
  },
  property: {
    id: "property-id",
    name: "Eli House",
    category: "Décorations",
    type: "Appartement",
  },
  seller: { id: "employee-id", firstName: "Leon", lastName: "Bad" },
  zoneId: null,
  zoneName: null,
}

const transaction = {
  id: "sale-id",
  client: row.client,
  property: row.property,
  seller: row.seller,
  transactionTypeId: "type-id",
  zone: null,
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 60,
  margin: { name: "Location LS", value: 10, operator: "increase" },
  // Lue comme un pourcentage : `type` est complété.
  taxes: [{ name: "Taxe de vente", type: "percent", value: 7 }],
  total: 71,
  createdAt,
  updatedAt,
}

const property = {
  id: "property-id",
  commercialMode: "both",
  rentalPrice: 60,
  salePrice: 25000,
  isAvailable: true,
}
const rentalType = {
  id: "type-id",
  name: "Location LS",
  value: 10,
  operator: "increase",
  commercialMode: "rental",
}
const saleType = {
  ...rentalType,
  id: "sale-type-id",
  name: "Ventes LS",
  commercialMode: "sale",
}
const salesTax = {
  id: "tax-1",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
}
const luxuryTax = {
  id: "tax-2",
  name: "Taxe de luxe",
  type: "percent",
  value: 10,
}
// Une taxe fixe : 500 $ ajoutés tels quels au prix.
const feeTax = {
  id: "tax-3",
  name: "Frais de dossier",
  type: "fixed",
  value: 500,
}

const input = {
  clientId: "client-id",
  propertyId: "property-id",
  transactionTypeId: "type-id",
  taxIds: ["tax-1"],
  keyCount: 2,
  keyNumber: "5049",
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({
    id: "user-id",
    employeeId: "employee-id",
  } as never)
  clients.getById.mockResolvedValue({ id: "client-id" } as never)
  properties.getById.mockResolvedValue(property as never)
  types.getById.mockResolvedValue(rentalType as never)
  taxes.getById.mockImplementation((async (id: string) => {
    if (id === "tax-1") return salesTax
    if (id === "tax-2") return luxuryTax
    if (id === "tax-3") return feeTax
    throw new NotFound("Taxe introuvable.")
  }) as never)
  write.create.mockResolvedValue(savedRow)
  read.findById.mockResolvedValue(row)
  read.findByIds.mockResolvedValue([])
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "getById",
    "transaction:read",
    () => TransactionsServicesImpl.getById("sale-id"),
  ],
  [
    "collections",
    "transaction:read",
    () => TransactionsServicesImpl.collections(),
  ],
  [
    "collectionsByClient",
    "transaction:read",
    () => TransactionsServicesImpl.collectionsByClient("client-id"),
  ],
  [
    "create",
    "transaction:create",
    () => TransactionsServicesImpl.create(input),
  ],
  [
    "update",
    "transaction:update",
    () => TransactionsServicesImpl.update("sale-id", { keyCount: 3 }),
  ],
  [
    "setStatusMany",
    "transaction:update",
    () =>
      TransactionsServicesImpl.setStatusMany({
        ids: ["sale-id"],
        status: "terminated",
      }),
  ],
  [
    "delete",
    "transaction:delete",
    () => TransactionsServicesImpl.delete("sale-id"),
  ],
  [
    "deleteMany",
    "transaction:delete",
    () => TransactionsServicesImpl.deleteMany({ ids: ["sale-id"] }),
  ],
] as const)("%s : contrôle d'accès", (_name, permission, call) => {
  test(`exige ${permission}`, async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(permission)
  })

  test("ForbiddenError sans la permission : ni lecture ni écriture", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError(permission))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    for (const method of [
      ...Object.values(read),
      ...Object.values(write),
      clients.getById,
      properties.getById,
      types.getById,
      taxes.getById,
    ]) {
      expect(method).not.toHaveBeenCalled()
    }
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe("getById", () => {
  test("renvoie la transaction avec le nom du client, du bien et du vendeur", async () => {
    expect(await TransactionsServicesImpl.getById("sale-id")).toEqual(
      transaction
    )
    expect(read.findById).toHaveBeenCalledWith("sale-id")
  })

  test("une ligne d'avant les types de taxe est lue comme un pourcentage", async () => {
    const { taxes: lines } = await TransactionsServicesImpl.getById("sale-id")
    expect(lines).toEqual([
      { name: "Taxe de vente", type: "percent", value: 7 },
    ])
  })

  test("une taxe fixe figée est relue telle quelle, avec son montant en dollars", async () => {
    read.findById.mockResolvedValue({
      ...row,
      transaction: {
        ...savedRow,
        taxes: [
          { name: "Frais de dossier", type: "fixed", value: 500 },
          { name: "Taxe de vente", type: "percent", value: 7 },
        ],
      },
    })
    const { taxes: lines } = await TransactionsServicesImpl.getById("sale-id")
    expect(lines).toEqual([
      { name: "Frais de dossier", type: "fixed", value: 500 },
      { name: "Taxe de vente", type: "percent", value: 7 },
    ])
  })

  test("NotFound si elle n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      TransactionsServicesImpl.getById("inconnue")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(TransactionsServicesImpl.getById("  ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("passe la query validée au repository et pagine le résultat", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 2 })
    const page = await TransactionsServicesImpl.collections({
      page: "2",
      pageSize: "25",
      statuses: "ongoing",
      search: "crown",
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pageSize: 25,
        statuses: ["ongoing"],
        search: "crown",
        orderBy: "createdAt",
        orderDirection: "desc",
      })
    )
    expect(page).toEqual({
      items: [transaction],
      total: 41,
      page: 2,
      pageSize: 25,
      pageCount: 2,
    })
  })

  test("ValidationError sur un statut inconnu : aucune lecture", async () => {
    await expect(
      TransactionsServicesImpl.collections({ statuses: "En cours" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("collectionsByClient", () => {
  test("cherche les transactions du client : sa recherche, ses filtres, son tri et sa page passent au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 7, totalPage: 2 })
    const page = await TransactionsServicesImpl.collectionsByClient(
      "client-id",
      {
        page: "2",
        pageSize: "5",
        search: "eli",
        statuses: "ongoing",
        commercialMode: "rental",
        orderBy: "total",
        orderDirection: "asc",
      }
    )
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: "client-id",
        page: 2,
        pageSize: 5,
        search: "eli",
        statuses: ["ongoing"],
        commercialMode: "rental",
        orderBy: "total",
        orderDirection: "asc",
      })
    )
    // Le total est celui des transactions du client qui correspondent, pas de la page.
    expect(page).toEqual({
      items: [transaction],
      total: 7,
      page: 2,
      pageSize: 5,
      pageCount: 2,
    })
  })

  test("le type du bien filtre aussi la liste du client", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionsServicesImpl.collectionsByClient("client-id", {
      propertyTypeId: "type-garage",
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: "client-id",
        propertyTypeId: "type-garage",
      })
    )
  })

  test("sans query : première page, tri par date décroissante, aucun autre filtre que le client", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionsServicesImpl.collectionsByClient("client-id")
    const [params] = read.findPage.mock.calls[0]
    expect(params).toMatchObject({
      clientId: "client-id",
      page: 1,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
    expect(params.statuses).toBeUndefined()
    expect(params.propertyId).toBeUndefined()
  })

  test("le compte d'un client : une page de taille 1 rend son nombre de contrats dans total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 12, totalPage: 12 })
    const page = await TransactionsServicesImpl.collectionsByClient(
      "client-id",
      { pageSize: 1 }
    )
    expect(page.total).toBe(12)
    expect(page.pageCount).toBe(12)
  })

  test("un client sans transaction : page vide, sans erreur", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    expect(
      await TransactionsServicesImpl.collectionsByClient("client-id")
    ).toMatchObject({ items: [], total: 0, pageCount: 0 })
  })

  test("l'identifiant de l'URL l'emporte sur un clientId glissé dans la query", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionsServicesImpl.collectionsByClient("client-id", {
      clientId: "autre-client",
    } as never)
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: "client-id" })
    )
  })

  test("ne lit pas la fiche du client : `client:read` n'est pas exigé", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionsServicesImpl.collectionsByClient("client-id")
    expect(clients.getById).not.toHaveBeenCalled()
    expect(accounts.requirePermission).toHaveBeenCalledTimes(1)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(
      TransactionsServicesImpl.collectionsByClient("  ")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("ValidationError sur un statut inconnu, une page ou une taille invalide : aucune lecture", async () => {
    for (const query of [
      { statuses: "En cours" },
      { page: "0" },
      { pageSize: "1000" },
      { orderBy: "password" },
    ]) {
      await expect(
        TransactionsServicesImpl.collectionsByClient(
          "client-id",
          query as never
        )
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("enregistre le prix du bien, la marge et les taxes figées, le total recalculé et le vendeur connecté", async () => {
    const created = await TransactionsServicesImpl.create(input)
    expect(write.create).toHaveBeenCalledWith(
      {
        clientId: "client-id",
        propertyId: "property-id",
        sellerId: "employee-id",
        transactionTypeId: "type-id",
        commercialMode: "rental",
        status: "ongoing",
        keyCount: 2,
        keyNumber: "5049",
        invoiceNumber: null,
        basePrice: 60,
        margin: { name: "Location LS", value: 10, operator: "increase" },
        taxes: [{ name: "Taxe de vente", type: "percent", value: 7 }],
        // 60 + 10 % = 66, puis 7 % de 66 = 5 : 71.
        total: 71,
      },
      expect.any(Function)
    )
    expect(read.findById).toHaveBeenCalledWith("sale-id")
    expect(created).toEqual(transaction)
  })

  test("un type de vente prend le prix de vente du bien", async () => {
    types.getById.mockResolvedValue(saleType as never)
    await TransactionsServicesImpl.create({
      ...input,
      transactionTypeId: "sale-type-id",
      taxIds: [],
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        commercialMode: "sale",
        basePrice: 25000,
        // 25 000 + 10 % = 27 500, sans taxe.
        total: 27500,
      }),
      expect.any(Function)
    )
  })

  test("un prix négocié remplace celui du bien, et le total le suit", async () => {
    await TransactionsServicesImpl.create({ ...input, basePrice: 100 })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        basePrice: 100,
        // 100 + 10 % = 110, puis 7 % de 110 = 8 (arrondi) : 118.
        total: 118,
      }),
      expect.any(Function)
    )
  })

  test("les taxes gardent l'ordre des cases cochées, un doublon ne compte qu'une fois", async () => {
    await TransactionsServicesImpl.create({
      ...input,
      taxIds: ["tax-2", "tax-1", "tax-2"],
    })
    expect(taxes.getById).toHaveBeenCalledTimes(2)
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        taxes: [
          { name: "Taxe de luxe", type: "percent", value: 10 },
          { name: "Taxe de vente", type: "percent", value: 7 },
        ],
        // 66 + 7 (10 % de 66, arrondi) + 5 (7 % de 66, arrondi) = 78.
        total: 78,
      }),
      expect.any(Function)
    )
  })

  test("une taxe fixe s'ajoute telle quelle au prix après marge, et sa copie garde son type", async () => {
    await TransactionsServicesImpl.create({ ...input, taxIds: ["tax-3"] })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        taxes: [{ name: "Frais de dossier", type: "fixed", value: 500 }],
        // 60 + 10 % = 66, puis 500 $ ajoutés tels quels : 566 (et non 500 % de 66).
        total: 566,
      }),
      expect.any(Function)
    )
  })

  test("un pourcentage se calcule sur le sous-total, jamais sur une taxe fixe ; l'ordre des cases ne change pas le total", async () => {
    for (const taxIds of [
      ["tax-1", "tax-3"],
      ["tax-3", "tax-1"],
    ]) {
      await TransactionsServicesImpl.create({ ...input, taxIds })
      expect(write.create).toHaveBeenLastCalledWith(
        expect.objectContaining({
          // 66 + 5 (7 % de 66) + 500 = 571 : les 7 % ne portent pas sur les 500 $.
          total: 571,
        }),
        expect.any(Function)
      )
    }
    // La copie garde l'ordre des cases : les types suivent chacun leur taxe.
    expect(write.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        taxes: [
          { name: "Frais de dossier", type: "fixed", value: 500 },
          { name: "Taxe de vente", type: "percent", value: 7 },
        ],
      }),
      expect.any(Function)
    )
  })

  test("une taxe fixe se calcule sur le prix négocié sans changer : son montant ne dépend pas du prix", async () => {
    await TransactionsServicesImpl.create({
      ...input,
      basePrice: 1000,
      taxIds: ["tax-3"],
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        // 1 000 + 10 % = 1 100, puis 500 $ : 1 600.
        total: 1600,
      }),
      expect.any(Function)
    )
  })

  test("sans taxe cochée : la liste est vide et aucune taxe n'est lue", async () => {
    await TransactionsServicesImpl.create({ ...input, taxIds: undefined })
    expect(taxes.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ taxes: [], total: 66 }),
      expect.any(Function)
    )
  })

  test("une marge à 0 ne change pas le prix", async () => {
    types.getById.mockResolvedValue({ ...rentalType, value: 0 } as never)
    await TransactionsServicesImpl.create({ ...input, taxIds: [] })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ total: 60 }),
      expect.any(Function)
    )
  })

  test("une réduction baisse le prix avant les taxes", async () => {
    types.getById.mockResolvedValue({
      ...rentalType,
      value: 20,
      operator: "decrease",
    } as never)
    await TransactionsServicesImpl.create({
      ...input,
      basePrice: 400,
      taxIds: [],
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        margin: { name: "Location LS", value: 20, operator: "decrease" },
        total: 320,
      }),
      expect.any(Function)
    )
  })

  test("la facture vide s'enregistre à null, une facture saisie est gardée", async () => {
    await TransactionsServicesImpl.create({ ...input, invoiceNumber: "  " })
    expect(write.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ invoiceNumber: null }),
      expect.any(Function)
    )
    await TransactionsServicesImpl.create({
      ...input,
      invoiceNumber: " F-1 ",
    })
    expect(write.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ invoiceNumber: "F-1" }),
      expect.any(Function)
    )
  })

  test("ne croit ni le vendeur, ni le total, ni la marge du corps de la requête", async () => {
    await TransactionsServicesImpl.create({
      ...input,
      sellerId: "autre",
      total: 1,
      margin: { name: "x", value: 100, operator: "decrease" },
      taxes: [{ name: "y", value: 0 }],
    } as never)
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        sellerId: "employee-id",
        total: 71,
        margin: { name: "Location LS", value: 10, operator: "increase" },
        taxes: [{ name: "Taxe de vente", type: "percent", value: 7 }],
      }),
      expect.any(Function)
    )
  })

  test("un bien en location seule accepte un type de location", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "rental",
      salePrice: 0,
    } as never)
    await TransactionsServicesImpl.create(input)
    expect(write.create).toHaveBeenCalledTimes(1)
  })

  test("BadRequest si le bien est en location seule et le type une vente", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "rental",
      salePrice: 0,
    } as never)
    types.getById.mockResolvedValue(saleType as never)
    await expect(TransactionsServicesImpl.create(input)).rejects.toThrow(
      new BadRequest("Ce bien n'est pas à vendre.")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("BadRequest si le bien est en vente seule et le type une location", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "sale",
      rentalPrice: 0,
    } as never)
    await expect(TransactionsServicesImpl.create(input)).rejects.toThrow(
      new BadRequest("Ce bien n'est pas proposé à la location.")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("BadRequest si le bien n'est pas disponible", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      isAvailable: false,
    } as never)
    await expect(TransactionsServicesImpl.create(input)).rejects.toThrow(
      new BadRequest("Ce bien n'est pas disponible.")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test.each([
    ["le client", () => clients.getById, "Client introuvable."],
    ["le bien", () => properties.getById, "Bien introuvable."],
    [
      "le type de transaction",
      () => types.getById,
      "Type de transaction introuvable.",
    ],
  ])(
    "BadRequest (pas 404) si %s n'existe pas : rien n'est écrit",
    async (_name, service, message) => {
      vi.mocked(service()).mockRejectedValue(new NotFound("introuvable"))
      await expect(TransactionsServicesImpl.create(input)).rejects.toThrow(
        new BadRequest(message)
      )
      expect(write.create).not.toHaveBeenCalled()
    }
  )

  test("BadRequest si une taxe cochée n'existe pas : rien n'est écrit", async () => {
    await expect(
      TransactionsServicesImpl.create({
        ...input,
        taxIds: ["tax-1", "inconnue"],
      })
    ).rejects.toThrow(new BadRequest("Taxe introuvable."))
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ForbiddenError si le rôle ne peut pas lire le type : la permission manquante est nommée", async () => {
    types.getById.mockRejectedValue(new ForbiddenError("transaction-type:read"))
    await expect(TransactionsServicesImpl.create(input)).rejects.toThrow(
      new ForbiddenError("transaction-type:read")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("NotFound si le compte n'a pas de fiche employé : aucune lecture ni écriture", async () => {
    accounts.requirePermission.mockResolvedValue({
      id: "user-id",
      employeeId: null,
    } as never)
    await expect(TransactionsServicesImpl.create(input)).rejects.toBeInstanceOf(
      NotFound
    )
    expect(clients.getById).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError (client, clés ou numéro absents) : aucune lecture ni écriture", async () => {
    for (const bad of [
      { ...input, clientId: "" },
      { ...input, keyCount: 0 },
      { ...input, keyNumber: " " },
      { ...input, basePrice: 0 },
    ]) {
      await expect(TransactionsServicesImpl.create(bad)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(clients.getById).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés", async () => {
    write.update.mockResolvedValue(savedRow)
    await TransactionsServicesImpl.update("sale-id", { status: "terminated" })
    expect(write.update).toHaveBeenCalledWith(
      "sale-id",
      { status: "terminated" },
      expect.any(Function)
    )
  })

  test("un changement de statut met le suivi à jour, les clés et la facture non", async () => {
    write.update.mockResolvedValue(savedRow)
    await TransactionsServicesImpl.update("sale-id", { status: "ongoing" })
    expect(write.update).toHaveBeenLastCalledWith(
      "sale-id",
      { status: "ongoing" },
      expect.any(Function)
    )
    await TransactionsServicesImpl.update("sale-id", {
      keyCount: 3,
      invoiceNumber: "F-9",
    })
    expect(write.update).toHaveBeenLastCalledWith(
      "sale-id",
      { keyCount: 3, invoiceNumber: "F-9" },
      undefined
    )
  })

  test("une facture vide l'efface (null), une facture saisie est gardée", async () => {
    write.update.mockResolvedValue(savedRow)
    await TransactionsServicesImpl.update("sale-id", { invoiceNumber: "" })
    expect(write.update).toHaveBeenLastCalledWith(
      "sale-id",
      { invoiceNumber: null },
      undefined
    )
    await TransactionsServicesImpl.update("sale-id", {
      invoiceNumber: " F-9 ",
    })
    expect(write.update).toHaveBeenLastCalledWith(
      "sale-id",
      { invoiceNumber: "F-9" },
      undefined
    )
  })

  test("relit la transaction avec ses liens", async () => {
    write.update.mockResolvedValue(savedRow)
    expect(
      await TransactionsServicesImpl.update("sale-id", { keyCount: 3 })
    ).toEqual(transaction)
    expect(read.findById).toHaveBeenCalledWith("sale-id")
  })

  test("le total et la marge ne se saisissent pas : ValidationError", async () => {
    await expect(
      TransactionsServicesImpl.update("sale-id", {
        total: 1,
        margin: { name: "Gratuit", value: 100, operator: "decrease" },
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si la transaction n'existe pas (ou plus) : aucune écriture", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      TransactionsServicesImpl.update("inconnue", { keyCount: 3 })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si elle est supprimée entre la lecture et l'écriture : rien n'est journalisé", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      TransactionsServicesImpl.update("sale-id", { keyCount: 3 })
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("ValidationError sur une modification vide : aucune écriture", async () => {
    await expect(
      TransactionsServicesImpl.update("sale-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("update : correction", () => {
  const otherClient = { ...row.client, id: "other-client-id" }
  const otherProperty = {
    ...property,
    id: "other-property-id",
    rentalPrice: 90,
  }
  const otherType = {
    id: "other-type-id",
    name: "Location BC",
    value: 20,
    operator: "increase",
    commercialMode: "rental",
  }
  // La taxe figée sur la transaction (7 %), que Marges et taxes a depuis passée à 12 %.
  const recordedTax = {
    name: "Taxe de vente",
    type: "percent" as const,
    value: 7,
  }

  beforeEach(() => {
    write.update.mockResolvedValue(savedRow)
    clients.getById.mockResolvedValue(otherClient as never)
    properties.getById.mockResolvedValue(otherProperty as never)
    types.getById.mockResolvedValue(otherType as never)
    taxes.getById.mockImplementation(
      async (id) =>
        (id === "tax-3" ? feeTax : { ...salesTax, value: 12 }) as never
    )
  })

  const written = () => write.update.mock.calls[0][1]

  test("des valeurs identiques ne relisent rien et n'écrivent rien", async () => {
    expect(
      await TransactionsServicesImpl.update("sale-id", {
        clientId: "client-id",
        propertyId: "property-id",
        transactionTypeId: "type-id",
      })
    ).toEqual(transaction)
    expect(clients.getById).not.toHaveBeenCalled()
    expect(properties.getById).not.toHaveBeenCalled()
    expect(types.getById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("un autre client : seul le lien change, ni le prix ni le total", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      clientId: "other-client-id",
    })
    expect(written()).toEqual({ clientId: "other-client-id" })
    expect(write.update.mock.calls[0][2]).toEqual(expect.any(Function))
    expect(properties.getById).not.toHaveBeenCalled()
    expect(types.getById).not.toHaveBeenCalled()
    expect(taxes.getById).not.toHaveBeenCalled()
  })

  test("un autre bien : son prix remplace l'ancien, la marge et les taxes restent figées", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      propertyId: "other-property-id",
    })
    // 90 $ + 10 % = 99 $, + 7 % = 106 $.
    expect(written()).toEqual({
      propertyId: "other-property-id",
      basePrice: 90,
      taxes: [recordedTax],
      total: 106,
    })
  })

  test("un autre bien avec un prix négocié : ce prix est gardé", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      propertyId: "other-property-id",
      basePrice: 100,
    })
    expect(written()).toMatchObject({ basePrice: 100, total: 118 })
  })

  test("un nouveau bien indisponible, ou qui ne se commercialise pas ainsi : BadRequest", async () => {
    properties.getById.mockResolvedValue({
      ...otherProperty,
      isAvailable: false,
    } as never)
    await expect(
      TransactionsServicesImpl.update("sale-id", {
        propertyId: "other-property-id",
      })
    ).rejects.toThrow("Ce bien n'est pas disponible.")
    properties.getById.mockResolvedValue({
      ...otherProperty,
      commercialMode: "sale",
    } as never)
    await expect(
      TransactionsServicesImpl.update("sale-id", {
        propertyId: "other-property-id",
      })
    ).rejects.toThrow("Ce bien n'est pas proposé à la location.")
    expect(write.update).not.toHaveBeenCalled()
  })

  test("un autre type du même mode : sa marge du jour, le prix gardé, le bien non relu", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      transactionTypeId: "other-type-id",
    })
    // 60 $ + 20 % = 72 $, + 7 % = 77 $.
    expect(written()).toEqual({
      transactionTypeId: "other-type-id",
      commercialMode: "rental",
      margin: { name: "Location BC", value: 20, operator: "increase" },
      basePrice: 60,
      taxes: [recordedTax],
      total: 77,
    })
    expect(properties.getById).not.toHaveBeenCalled()
  })

  test("de la location à la vente : le bien est relu, son prix de vente repris, indisponible compris", async () => {
    types.getById.mockResolvedValue(saleType as never)
    properties.getById.mockResolvedValue({
      ...property,
      isAvailable: false,
    } as never)
    await TransactionsServicesImpl.update("sale-id", {
      transactionTypeId: "sale-type-id",
    })
    expect(properties.getById).toHaveBeenCalledWith("property-id")
    expect(written()).toMatchObject({
      commercialMode: "sale",
      basePrice: 25000,
    })
  })

  test("de la location à la vente d'un bien en location seule : BadRequest", async () => {
    types.getById.mockResolvedValue(saleType as never)
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "rental",
    } as never)
    await expect(
      TransactionsServicesImpl.update("sale-id", {
        transactionTypeId: "sale-type-id",
      })
    ).rejects.toThrow("Ce bien n'est pas à vendre.")
    expect(write.update).not.toHaveBeenCalled()
  })

  test("les taxes gardées restent à leur taux, les ajoutées prennent celui du jour", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      keptTaxes: [recordedTax],
      taxIds: ["tax-3"],
    })
    // 66 $ + 7 % (5 $) + 500 $ = 571 $.
    expect(written()).toEqual({
      basePrice: 60,
      taxes: [
        recordedTax,
        { name: "Frais de dossier", type: "fixed", value: 500 },
      ],
      total: 571,
    })
    expect(taxes.getById).toHaveBeenCalledTimes(1)
  })

  test("une liste de taxes vide les retire toutes", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      keptTaxes: [],
      taxIds: [],
    })
    expect(written()).toMatchObject({ taxes: [], total: 66 })
  })

  test("les mêmes taxes renvoyées ne changent rien", async () => {
    await TransactionsServicesImpl.update("sale-id", {
      keptTaxes: [recordedTax],
    })
    expect(write.update).not.toHaveBeenCalled()
  })

  test("on ne choisit pas le taux d'une taxe gardée : BadRequest si elle n'est pas sur la transaction", async () => {
    for (const keptTaxes of [
      [{ ...recordedTax, value: 1 }],
      [recordedTax, recordedTax],
    ]) {
      await expect(
        TransactionsServicesImpl.update("sale-id", { keptTaxes })
      ).rejects.toBeInstanceOf(BadRequest)
    }
    expect(write.update).not.toHaveBeenCalled()
  })

  test("une référence introuvable est une erreur de saisie (400)", async () => {
    clients.getById.mockRejectedValue(new NotFound("Client introuvable."))
    await expect(
      TransactionsServicesImpl.update("sale-id", { clientId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("setStatusMany", () => {
  test("écrit le statut avec la règle du suivi et rend compte transaction par transaction", async () => {
    write.setStatusMany.mockResolvedValue(["a", "c"])
    expect(
      await TransactionsServicesImpl.setStatusMany({
        ids: ["a", "b", "c", "a"],
        status: "terminated",
      })
    ).toEqual({
      success: ["a", "c"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    })
    // Un identifiant coché deux fois ne compte qu'une fois.
    expect(write.setStatusMany).toHaveBeenCalledWith(
      ["a", "b", "c"],
      "terminated",
      expect.any(Function)
    )
  })

  test("la règle du suivi est celle de `transaction-stats`, au même instant pour tout le lot", async () => {
    write.setStatusMany.mockResolvedValue(["sale-id"])
    await TransactionsServicesImpl.setStatusMany({
      ids: ["sale-id"],
      status: "missing",
    })
    const track = write.setStatusMany.mock.calls[0][2]
    track(savedRow, null)
    track({ ...savedRow, id: "other-id" }, null)
    const [first, second] = stats.trackingRow.mock.calls
    expect(first).toEqual([savedRow, null, expect.any(Date)])
    expect(second[2]).toBe(first[2])
  })

  test.each([
    ["une sélection vide", { ids: [], status: "terminated" }],
    ["un statut inconnu", { ids: ["a"], status: "archived" }],
    ["un statut absent", { ids: ["a"] }],
    [
      "plus de 100 identifiants",
      {
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
        status: "terminated",
      },
    ],
  ])("ValidationError sur %s : aucune écriture", async (_name, dto) => {
    await expect(
      TransactionsServicesImpl.setStatusMany(dto as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.setStatusMany).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("suppression douce, sans règle de suivi : le repository retire la ligne", async () => {
    write.delete.mockResolvedValue(true)
    await TransactionsServicesImpl.delete("sale-id")
    expect(write.delete).toHaveBeenCalledWith("sale-id")
  })

  test("NotFound si la transaction n'existe pas (ou plus) : aucune écriture", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      TransactionsServicesImpl.delete("inconnue")
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("NotFound si elle est supprimée entre la lecture et l'écriture : rien n'est journalisé", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      TransactionsServicesImpl.delete("sale-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("rend compte transaction par transaction, dans l'ordre de la demande", async () => {
    write.deleteMany.mockResolvedValue(["a", "c"])
    expect(
      await TransactionsServicesImpl.deleteMany({ ids: ["a", "b", "c"] })
    ).toEqual({
      success: ["a", "c"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b", "c"])
  })

  test("ne lève pas quand tout échoue : le détail est dans fail", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await TransactionsServicesImpl.deleteMany({ ids: ["a"] })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(1)
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      TransactionsServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("suivi des statistiques", () => {
  const written = { ...savedRow, id: "written-id" }
  const previous = { transactionId: "written-id" } as never

  // La règle (fin du contrat, jours, cumul) est testée dans `transaction-stats/` : ici, seulement que la
  // création et le changement de statut la reçoivent, avec la ligne écrite, la ligne d'avant et un seul instant.
  // La suppression n'en reçoit pas : elle retire la ligne de suivi.
  test.each([
    [
      "create",
      async () => {
        write.create.mockResolvedValue(savedRow)
        await TransactionsServicesImpl.create(input)
        return write.create.mock.calls[0][1]
      },
    ],
    [
      "update",
      async () => {
        write.update.mockResolvedValue(savedRow)
        await TransactionsServicesImpl.update("sale-id", {
          status: "investigation",
        })
        return write.update.mock.calls[0][2]!
      },
    ],
  ])("%s : le repository reçoit la règle du suivi", async (_name, call) => {
    const row = { transactionId: "written-id" } as never
    stats.trackingRow.mockReturnValue(row)

    const track = await call()
    expect(track(written, previous)).toBe(row)
    expect(stats.trackingRow).toHaveBeenCalledWith(
      written,
      previous,
      expect.any(Date)
    )

    // Un seul instant par écriture, même pour plusieurs transactions.
    track(written, null)
    const [first, second] = stats.trackingRow.mock.calls
    expect(second[2]).toBe(first[2])
  })
})

// Le journal d'audit (`decisions/historique-des-actions.md`) : chaque écriture réussie laisse une ligne ; un refus, un échec ou une
// modification sans effet n'en laissent aucune. `changes` et `values` sont les vraies fonctions : on lit ce que le journal écrirait.
describe("journal d'audit", () => {
  // La même transaction, lue avec d'autres valeurs.
  const rowWith = (
    changes: Partial<TransactionsSqlInfer>,
    id = "sale-id"
  ): TransactionRow => ({
    ...row,
    transaction: { ...savedRow, ...changes, id },
  })

  describe("create", () => {
    test("écrit transaction.created : l'auteur, le bien figé comme cible, le client (recherche), le numéro de clé cherchable, la saisie et le mode", async () => {
      await TransactionsServicesImpl.create(input)

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: "employee-id",
        action: "transaction.created",
        targetId: "sale-id",
        targetLabel: "Eli House",
        searchTerms: ["Mitch Crown", "5049"],
        data: {
          input: {
            clientId: { id: "client-id", label: "Mitch Crown" },
            propertyId: { id: "property-id", label: "Eli House" },
            transactionTypeId: { id: "type-id", label: "Location LS" },
            status: "ongoing",
            keyCount: 2,
            keyNumber: "5049",
            basePrice: 60,
            taxes: [{ name: "Taxe de vente", type: "percent", value: 7 }],
            total: 71,
          },
          context: { commercialMode: "rental" },
        },
      })
    })

    test("une vente porte son mode : c'est lui qui la range en « vente » ou en « location »", async () => {
      read.findById.mockResolvedValue(rowWith({ commercialMode: "sale" }))
      await TransactionsServicesImpl.create(input)
      expect(audit.record.mock.calls[0][0].data?.context).toEqual({
        commercialMode: "sale",
      })
    })

    test("une facture saisie à la création est cherchable aussi", async () => {
      read.findById.mockResolvedValue(rowWith({ invoiceNumber: "F-12" }))
      await TransactionsServicesImpl.create(input)
      expect(audit.record.mock.calls[0][0].searchTerms).toEqual([
        "Mitch Crown",
        "5049",
        "F-12",
      ])
    })

    test("une transaction refusée (bien indisponible) n'écrit rien", async () => {
      properties.getById.mockResolvedValue({
        ...property,
        isAvailable: false,
      } as never)
      await expect(
        TransactionsServicesImpl.create(input)
      ).rejects.toBeInstanceOf(BadRequest)
      expect(write.create).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("update", () => {
    test("écrit transaction.updated avec l'ancien et le nouveau statut, et le mode", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce(rowWith({ status: "terminated" }))
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", { status: "terminated" })

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: "employee-id",
        action: "transaction.updated",
        targetId: "sale-id",
        targetLabel: "Mitch Crown · Eli House",
        searchTerms: ["5049"],
        data: {
          changes: [{ field: "status", from: "ongoing", to: "terminated" }],
          context: { commercialMode: "rental" },
        },
      })
    })

    test("les clés et la facture : seuls les champs modifiés, dans l'ordre du catalogue ; la nouvelle facture devient cherchable", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce(rowWith({ keyCount: 3, invoiceNumber: "F-9" }))
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", {
        invoiceNumber: "F-9",
        keyCount: 3,
      })
      const event = audit.record.mock.calls[0][0]
      expect(event.data?.changes).toEqual([
        { field: "keyCount", from: 2, to: 3 },
        { field: "invoiceNumber", from: null, to: "F-9" },
      ])
      expect(event.searchTerms).toEqual(["5049", "F-9"])
    })

    test("effacer la facture écrit l'ancienne, puis rien", async () => {
      read.findById
        .mockResolvedValueOnce(rowWith({ invoiceNumber: "F-9" }))
        .mockResolvedValueOnce(row)
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", { invoiceNumber: "" })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        { field: "invoiceNumber", from: "F-9", to: null },
      ])
    })

    test("les taxes d'avant les types de taxe (sans `type`) ne font pas de faux changement", async () => {
      // `savedRow` porte une taxe sans `type` : lue comme un pourcentage avant comme après.
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce(rowWith({ keyCount: 3 }))
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", { keyCount: 3 })
      expect(
        audit.record.mock.calls[0][0].data?.changes?.map((c) => c.field)
      ).toEqual(["keyCount"])
    })

    test("renvoyer les mêmes valeurs n'écrit aucune ligne", async () => {
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", {
        status: "ongoing",
        keyCount: 2,
        keyNumber: " 5049 ",
        invoiceNumber: "",
      })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("un compte sans fiche employé écrit quand même, sans auteur", async () => {
      accounts.requirePermission.mockResolvedValue({
        employeeId: null,
      } as never)
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce(rowWith({ keyCount: 3 }))
      write.update.mockResolvedValue(savedRow)
      await TransactionsServicesImpl.update("sale-id", { keyCount: 3 })
      expect(audit.record.mock.calls[0][0].authorId).toBeNull()
    })
  })

  describe("setStatusMany", () => {
    test("une ligne par transaction dont le statut change, avec l'ancien et le nouveau", async () => {
      read.findByIds.mockResolvedValue([
        rowWith({ status: "terminated" }, "c"),
        rowWith({}, "a"),
        rowWith({}, "b"),
      ])
      // « b » est supprimée entre la lecture et l'écriture ; « c » avait déjà ce statut.
      write.setStatusMany.mockResolvedValue(["c", "a"])
      await TransactionsServicesImpl.setStatusMany({
        ids: ["a", "b", "c"],
        status: "terminated",
      })

      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany.mock.calls[0][0]).toEqual([
        expect.objectContaining({
          authorId: "employee-id",
          action: "transaction.updated",
          targetId: "a",
          targetLabel: "Mitch Crown · Eli House",
          data: {
            changes: [{ field: "status", from: "ongoing", to: "terminated" }],
            context: { commercialMode: "rental" },
          },
        }),
      ])
    })

    test("rien ne change : aucune ligne", async () => {
      read.findByIds.mockResolvedValue([rowWith({}, "a")])
      write.setStatusMany.mockResolvedValue(["a"])
      await TransactionsServicesImpl.setStatusMany({
        ids: ["a"],
        status: "ongoing",
      })
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })
  })

  describe("delete", () => {
    test("écrit transaction.deleted avec l'instantané, prix et taxes figés compris", async () => {
      write.delete.mockResolvedValue(true)
      await TransactionsServicesImpl.delete("sale-id")

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: "employee-id",
        action: "transaction.deleted",
        targetId: "sale-id",
        targetLabel: "Mitch Crown · Eli House",
        searchTerms: ["5049"],
        data: {
          snapshot: {
            clientId: { id: "client-id", label: "Mitch Crown" },
            propertyId: { id: "property-id", label: "Eli House" },
            transactionTypeId: { id: "type-id", label: "Location LS" },
            status: "ongoing",
            keyCount: 2,
            keyNumber: "5049",
            basePrice: 60,
            taxes: [{ name: "Taxe de vente", type: "percent", value: 7 }],
            total: 71,
          },
          context: { commercialMode: "rental" },
        },
      })
    })
  })

  describe("deleteMany", () => {
    test("une ligne par transaction réellement supprimée, dans l'ordre de la demande, chacune avec son mode", async () => {
      // La base rend les lignes et les ids supprimés dans son ordre, pas dans celui de la demande.
      read.findByIds.mockResolvedValue([
        rowWith({ commercialMode: "sale" }, "c"),
        rowWith({}, "a"),
        rowWith({}, "b"),
      ])
      write.deleteMany.mockResolvedValue(["c", "a"])
      await TransactionsServicesImpl.deleteMany({ ids: ["a", "b", "c", "d"] })

      expect(read.findByIds).toHaveBeenCalledWith(["a", "b", "c", "d"])
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a", "c"])
      expect(events.map((event) => event.action)).toEqual([
        "transaction.deleted",
        "transaction.deleted",
      ])
      expect(events.map((event) => event.data?.context)).toEqual([
        { commercialMode: "rental" },
        { commercialMode: "sale" },
      ])
      expect(events[0]).toMatchObject({
        authorId: "employee-id",
        targetLabel: "Mitch Crown · Eli House",
        data: { snapshot: { total: 71 } },
      })
    })

    test("aucune transaction supprimée : aucune ligne", async () => {
      read.findByIds.mockResolvedValue([rowWith({}, "a")])
      write.deleteMany.mockResolvedValue([])
      await TransactionsServicesImpl.deleteMany({ ids: ["a"] })
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })

    test("une transaction supprimée entre la lecture et l'écriture n'a pas de ligne", async () => {
      read.findByIds.mockResolvedValue([rowWith({}, "a")])
      write.deleteMany.mockResolvedValue(["a", "b"])
      await TransactionsServicesImpl.deleteMany({ ids: ["a", "b"] })
      expect(
        audit.recordMany.mock.calls[0][0].map((event) => event.targetId)
      ).toEqual(["a"])
    })
  })

  test("sans permission, rien n'est lu ni journalisé", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("transaction")
    )
    await expect(
      TransactionsServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findByIds).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
