// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import type { SaleLocationsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { SaleLocationRow } from "../entities/repository"
import { SaleLocationsReadRepositoriesImpl } from "../repositories/read"
import { SaleLocationsWriteRepositoriesImpl } from "../repositories/write"
import { SaleLocationsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/properties/services", () => ({
  PropertiesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/transaction-types/services", () => ({
  TransactionTypesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/taxes/services", () => ({
  TaxesServicesImpl: { getById: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  SaleLocationsReadRepositoriesImpl: { findById: vi.fn(), findPage: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  SaleLocationsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const clients = vi.mocked(ClientsServicesImpl)
const properties = vi.mocked(PropertiesServicesImpl)
const types = vi.mocked(TransactionTypesServicesImpl)
const taxes = vi.mocked(TaxesServicesImpl)
const read = vi.mocked(SaleLocationsReadRepositoriesImpl)
const write = vi.mocked(SaleLocationsWriteRepositoriesImpl)

const createdAt = new Date("2026-10-06T00:48:00Z")
const updatedAt = new Date("2026-10-06T01:00:00Z")

const savedRow: SaleLocationsSqlInfer = {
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
  taxes: [{ name: "Taxe de vente", value: 7 }],
  total: 71,
  createdAt,
  updatedAt,
  deletedAt: null,
}

const row: SaleLocationRow = {
  saleLocation: savedRow,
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
}

const saleLocation = {
  id: "sale-id",
  client: row.client,
  property: row.property,
  seller: row.seller,
  transactionTypeId: "type-id",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 60,
  margin: { name: "Location LS", value: 10, operator: "increase" },
  taxes: [{ name: "Taxe de vente", value: 7 }],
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
const salesTax = { id: "tax-1", name: "Taxe de vente", value: 7 }
const luxuryTax = { id: "tax-2", name: "Taxe de luxe", value: 10 }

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
    throw new NotFound("Taxe introuvable.")
  }) as never)
  write.create.mockResolvedValue(savedRow)
  read.findById.mockResolvedValue(row)
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "getById",
    "sale-location:read",
    () => SaleLocationsServicesImpl.getById("sale-id"),
  ],
  [
    "collections",
    "sale-location:read",
    () => SaleLocationsServicesImpl.collections(),
  ],
  [
    "collectionsByClient",
    "sale-location:read",
    () => SaleLocationsServicesImpl.collectionsByClient("client-id"),
  ],
  [
    "create",
    "sale-location:create",
    () => SaleLocationsServicesImpl.create(input),
  ],
  [
    "update",
    "sale-location:update",
    () => SaleLocationsServicesImpl.update("sale-id", { keyCount: 3 }),
  ],
  [
    "delete",
    "sale-location:delete",
    () => SaleLocationsServicesImpl.delete("sale-id"),
  ],
  [
    "deleteMany",
    "sale-location:delete",
    () => SaleLocationsServicesImpl.deleteMany({ ids: ["sale-id"] }),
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
    expect(await SaleLocationsServicesImpl.getById("sale-id")).toEqual(
      saleLocation
    )
    expect(read.findById).toHaveBeenCalledWith("sale-id")
  })

  test("NotFound si elle n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      SaleLocationsServicesImpl.getById("inconnue")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(
      SaleLocationsServicesImpl.getById("  ")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("passe la query validée au repository et pagine le résultat", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 2 })
    const page = await SaleLocationsServicesImpl.collections({
      page: "2",
      pageSize: "25",
      status: "ongoing",
      search: "crown",
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pageSize: 25,
        status: "ongoing",
        search: "crown",
        orderBy: "createdAt",
        orderDirection: "desc",
      })
    )
    expect(page).toEqual({
      items: [saleLocation],
      total: 41,
      page: 2,
      pageSize: 25,
      pageCount: 2,
    })
  })

  test("ValidationError sur un statut inconnu : aucune lecture", async () => {
    await expect(
      SaleLocationsServicesImpl.collections({ status: "En cours" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("collectionsByClient", () => {
  test("cherche les transactions du client : sa recherche, ses filtres, son tri et sa page passent au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 7, totalPage: 2 })
    const page = await SaleLocationsServicesImpl.collectionsByClient(
      "client-id",
      {
        page: "2",
        pageSize: "5",
        search: "eli",
        status: "ongoing",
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
        status: "ongoing",
        commercialMode: "rental",
        orderBy: "total",
        orderDirection: "asc",
      })
    )
    // Le total est celui des transactions du client qui correspondent, pas de la page.
    expect(page).toEqual({
      items: [saleLocation],
      total: 7,
      page: 2,
      pageSize: 5,
      pageCount: 2,
    })
  })

  test("le type du bien filtre aussi la liste du client", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await SaleLocationsServicesImpl.collectionsByClient("client-id", {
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
    await SaleLocationsServicesImpl.collectionsByClient("client-id")
    const [params] = read.findPage.mock.calls[0]
    expect(params).toMatchObject({
      clientId: "client-id",
      page: 1,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
    expect(params.status).toBeUndefined()
    expect(params.propertyId).toBeUndefined()
  })

  test("le compte d'un client : une page de taille 1 rend son nombre de contrats dans total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 12, totalPage: 12 })
    const page = await SaleLocationsServicesImpl.collectionsByClient(
      "client-id",
      { pageSize: 1 }
    )
    expect(page.total).toBe(12)
    expect(page.pageCount).toBe(12)
  })

  test("un client sans transaction : page vide, sans erreur", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    expect(
      await SaleLocationsServicesImpl.collectionsByClient("client-id")
    ).toMatchObject({ items: [], total: 0, pageCount: 0 })
  })

  test("l'identifiant de l'URL l'emporte sur un clientId glissé dans la query", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await SaleLocationsServicesImpl.collectionsByClient("client-id", {
      clientId: "autre-client",
    } as never)
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: "client-id" })
    )
  })

  test("ne lit pas la fiche du client : `client:read` n'est pas exigé", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await SaleLocationsServicesImpl.collectionsByClient("client-id")
    expect(clients.getById).not.toHaveBeenCalled()
    expect(accounts.requirePermission).toHaveBeenCalledTimes(1)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(
      SaleLocationsServicesImpl.collectionsByClient("  ")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("ValidationError sur un statut inconnu, une page ou une taille invalide : aucune lecture", async () => {
    for (const query of [
      { status: "En cours" },
      { page: "0" },
      { pageSize: "1000" },
      { orderBy: "password" },
    ]) {
      await expect(
        SaleLocationsServicesImpl.collectionsByClient(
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
    const created = await SaleLocationsServicesImpl.create(input)
    expect(write.create).toHaveBeenCalledWith({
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
      taxes: [{ name: "Taxe de vente", value: 7 }],
      // 60 + 10 % = 66, puis 7 % de 66 = 5 : 71.
      total: 71,
    })
    expect(read.findById).toHaveBeenCalledWith("sale-id")
    expect(created).toEqual(saleLocation)
  })

  test("un type de vente prend le prix de vente du bien", async () => {
    types.getById.mockResolvedValue(saleType as never)
    await SaleLocationsServicesImpl.create({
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
      })
    )
  })

  test("un prix négocié remplace celui du bien, et le total le suit", async () => {
    await SaleLocationsServicesImpl.create({ ...input, basePrice: 100 })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        basePrice: 100,
        // 100 + 10 % = 110, puis 7 % de 110 = 8 (arrondi) : 118.
        total: 118,
      })
    )
  })

  test("les taxes gardent l'ordre des cases cochées, un doublon ne compte qu'une fois", async () => {
    await SaleLocationsServicesImpl.create({
      ...input,
      taxIds: ["tax-2", "tax-1", "tax-2"],
    })
    expect(taxes.getById).toHaveBeenCalledTimes(2)
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        taxes: [
          { name: "Taxe de luxe", value: 10 },
          { name: "Taxe de vente", value: 7 },
        ],
        // 66 + 7 (10 % de 66, arrondi) + 5 (7 % de 66, arrondi) = 78.
        total: 78,
      })
    )
  })

  test("sans taxe cochée : la liste est vide et aucune taxe n'est lue", async () => {
    await SaleLocationsServicesImpl.create({ ...input, taxIds: undefined })
    expect(taxes.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ taxes: [], total: 66 })
    )
  })

  test("une marge à 0 ne change pas le prix", async () => {
    types.getById.mockResolvedValue({ ...rentalType, value: 0 } as never)
    await SaleLocationsServicesImpl.create({ ...input, taxIds: [] })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ total: 60 })
    )
  })

  test("une réduction baisse le prix avant les taxes", async () => {
    types.getById.mockResolvedValue({
      ...rentalType,
      value: 20,
      operator: "decrease",
    } as never)
    await SaleLocationsServicesImpl.create({
      ...input,
      basePrice: 400,
      taxIds: [],
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        margin: { name: "Location LS", value: 20, operator: "decrease" },
        total: 320,
      })
    )
  })

  test("la facture vide s'enregistre à null, une facture saisie est gardée", async () => {
    await SaleLocationsServicesImpl.create({ ...input, invoiceNumber: "  " })
    expect(write.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ invoiceNumber: null })
    )
    await SaleLocationsServicesImpl.create({
      ...input,
      invoiceNumber: " F-1 ",
    })
    expect(write.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ invoiceNumber: "F-1" })
    )
  })

  test("ne croit ni le vendeur, ni le total, ni la marge du corps de la requête", async () => {
    await SaleLocationsServicesImpl.create({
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
        taxes: [{ name: "Taxe de vente", value: 7 }],
      })
    )
  })

  test("un bien en location seule accepte un type de location", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "rental",
      salePrice: 0,
    } as never)
    await SaleLocationsServicesImpl.create(input)
    expect(write.create).toHaveBeenCalledTimes(1)
  })

  test("BadRequest si le bien est en location seule et le type une vente", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      commercialMode: "rental",
      salePrice: 0,
    } as never)
    types.getById.mockResolvedValue(saleType as never)
    await expect(SaleLocationsServicesImpl.create(input)).rejects.toThrow(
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
    await expect(SaleLocationsServicesImpl.create(input)).rejects.toThrow(
      new BadRequest("Ce bien n'est pas proposé à la location.")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("BadRequest si le bien n'est pas disponible", async () => {
    properties.getById.mockResolvedValue({
      ...property,
      isAvailable: false,
    } as never)
    await expect(SaleLocationsServicesImpl.create(input)).rejects.toThrow(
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
      await expect(SaleLocationsServicesImpl.create(input)).rejects.toThrow(
        new BadRequest(message)
      )
      expect(write.create).not.toHaveBeenCalled()
    }
  )

  test("BadRequest si une taxe cochée n'existe pas : rien n'est écrit", async () => {
    await expect(
      SaleLocationsServicesImpl.create({
        ...input,
        taxIds: ["tax-1", "inconnue"],
      })
    ).rejects.toThrow(new BadRequest("Taxe introuvable."))
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ForbiddenError si le rôle ne peut pas lire le type : la permission manquante est nommée", async () => {
    types.getById.mockRejectedValue(new ForbiddenError("transaction-type:read"))
    await expect(SaleLocationsServicesImpl.create(input)).rejects.toThrow(
      new ForbiddenError("transaction-type:read")
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("NotFound si le compte n'a pas de fiche employé : aucune lecture ni écriture", async () => {
    accounts.requirePermission.mockResolvedValue({
      id: "user-id",
      employeeId: null,
    } as never)
    await expect(
      SaleLocationsServicesImpl.create(input)
    ).rejects.toBeInstanceOf(NotFound)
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
      await expect(
        SaleLocationsServicesImpl.create(bad)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(clients.getById).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés", async () => {
    write.update.mockResolvedValue(savedRow)
    await SaleLocationsServicesImpl.update("sale-id", { status: "terminated" })
    expect(write.update).toHaveBeenCalledWith("sale-id", {
      status: "terminated",
    })
  })

  test("une facture vide l'efface (null), une facture saisie est gardée", async () => {
    write.update.mockResolvedValue(savedRow)
    await SaleLocationsServicesImpl.update("sale-id", { invoiceNumber: "" })
    expect(write.update).toHaveBeenLastCalledWith("sale-id", {
      invoiceNumber: null,
    })
    await SaleLocationsServicesImpl.update("sale-id", {
      invoiceNumber: " F-9 ",
    })
    expect(write.update).toHaveBeenLastCalledWith("sale-id", {
      invoiceNumber: "F-9",
    })
  })

  test("relit la transaction avec ses liens", async () => {
    write.update.mockResolvedValue(savedRow)
    expect(
      await SaleLocationsServicesImpl.update("sale-id", { keyCount: 3 })
    ).toEqual(saleLocation)
    expect(read.findById).toHaveBeenCalledWith("sale-id")
  })

  test("le prix, la marge et les taxes ne se modifient pas : ValidationError", async () => {
    await expect(
      SaleLocationsServicesImpl.update("sale-id", {
        total: 1,
        basePrice: 1,
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si la transaction n'existe pas (ou plus)", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      SaleLocationsServicesImpl.update("inconnue", { keyCount: 3 })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide : aucune écriture", async () => {
    await expect(
      SaleLocationsServicesImpl.update("sale-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("suppression douce", async () => {
    write.delete.mockResolvedValue(true)
    await SaleLocationsServicesImpl.delete("sale-id")
    expect(write.delete).toHaveBeenCalledWith("sale-id")
  })

  test("NotFound si la transaction n'existe pas (ou plus)", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      SaleLocationsServicesImpl.delete("inconnue")
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("deleteMany", () => {
  test("rend compte transaction par transaction, dans l'ordre de la demande", async () => {
    write.deleteMany.mockResolvedValue(["a", "c"])
    expect(
      await SaleLocationsServicesImpl.deleteMany({ ids: ["a", "b", "c"] })
    ).toEqual({
      success: ["a", "c"],
      fail: [{ id: "b", reason: "Location ou vente introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b", "c"])
  })

  test("ne lève pas quand tout échoue : le détail est dans fail", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await SaleLocationsServicesImpl.deleteMany({ ids: ["a"] })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(1)
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      SaleLocationsServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})
