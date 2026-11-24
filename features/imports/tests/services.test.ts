// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest } from "@/core/http/http-errors"
import type {
  ClientsSqlInfer,
  EmployeesSqlInfer,
  TransactionsSqlInfer,
  TransactionTypesSqlInfer,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import type { ImportTransactionDto } from "../dto/schema"
import { ImportsReadRepositoriesImpl } from "../repositories/read"
import { ImportsWriteRepositoriesImpl } from "../repositories/write"
import { ImportsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: { attach: vi.fn(), replace: vi.fn() },
}))
vi.mock("@/features/transaction-stats/services", () => ({
  TransactionStatsServicesImpl: { trackingRow: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  ImportsReadRepositoriesImpl: {
    findClientsCreatedAt: vi.fn(),
    findEmployeesCreatedAt: vi.fn(),
    findPropertiesCreatedAt: vi.fn(),
    findTransactionTypes: vi.fn(),
    findTransaction: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  ImportsWriteRepositoriesImpl: {
    createTransaction: vi.fn(),
    upsertTransactionJournal: vi.fn(),
  },
}))
// Le journal d'audit est réel (c'est lui qui range la ligne : catégorie, texte de recherche) ; seule sa base est une doublure.
vi.mock("@/features/audit/repositories/read", () => ({
  AuditReadRepositoriesImpl: {},
}))
vi.mock("@/features/audit/repositories/write", () => ({
  AuditWriteRepositoriesImpl: { createMany: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const stats = vi.mocked(TransactionStatsServicesImpl)
const read = vi.mocked(ImportsReadRepositoriesImpl)
const write = vi.mocked(ImportsWriteRepositoriesImpl)

const clientCreatedAt = "2026-04-09T23:34:30.000Z"
const sellerCreatedAt = "2026-04-11T20:00:00.000Z"
const propertyCreatedAt = "2024-11-09T09:17:54.000Z"
const createdAt = "2026-06-01T20:10:00.000Z"
const updatedAt = "2026-06-20T18:00:00.000Z"

const clientRow = {
  id: "client-id",
  firstName: "Mitch",
  lastName: "Crown",
} as ClientsSqlInfer
const sellerRow = {
  id: "seller-id",
  firstName: "Leon",
  lastName: "Bad",
} as EmployeesSqlInfer
const typeRow = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
} as TransactionTypesSqlInfer
// La ligne que la base rend après l'écriture : c'est d'elle que le journal est fait.
const savedRow = {
  id: "transaction-id",
  clientId: "client-id",
  propertyId: "property-id",
  sellerId: "seller-id",
  transactionTypeId: "type-id",
  commercialMode: "rental",
  status: "ongoing",
  keyCount: 2,
  keyNumber: "5049",
  invoiceNumber: null,
  basePrice: 85,
  margin: { name: "Location LS", value: 0, operator: "increase" },
  taxes: [],
  total: 85,
  createdAt: new Date(createdAt),
  updatedAt: new Date(updatedAt),
  deletedAt: null,
} as TransactionsSqlInfer

// Une location de la V1 sans taxe : tout existe déjà dans la V2.
function dto(overrides: Partial<ImportTransactionDto> = {}) {
  return {
    client: {
      firstName: "Mitch",
      lastName: "Crown",
      gender: "male",
      createdAt: clientCreatedAt,
    },
    property: {
      name: "Eli House",
      variantName: null,
      createdAt: propertyCreatedAt,
    },
    seller: {
      firstName: "Leon",
      lastName: "Bad",
      gender: "male",
      createdAt: sellerCreatedAt,
      deletedAt: null,
    },
    service: "Location LS",
    status: "ongoing",
    sellingPrice: 85,
    unitPrice: 0,
    taxes: [],
    keyQuantity: 2,
    keyNumber: "5049",
    invoice: null,
    createdAt,
    updatedAt,
    ...overrides,
  } satisfies ImportTransactionDto
}

function written() {
  return write.createTransaction.mock.calls[0]?.[0]
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
  read.findClientsCreatedAt.mockResolvedValue([clientRow])
  read.findEmployeesCreatedAt.mockResolvedValue([sellerRow])
  read.findPropertiesCreatedAt.mockResolvedValue([
    { id: "property-id", name: "Eli House" },
  ])
  read.findTransactionTypes.mockResolvedValue([typeRow])
  read.findTransaction.mockResolvedValue(null)
  write.createTransaction.mockResolvedValue(savedRow)
  write.upsertTransactionJournal.mockResolvedValue("created")
})

describe("droit et validation", () => {
  test("exige `import:run` avant de lire ou d'écrire quoi que ce soit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("import:run")
    )

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toBeInstanceOf(
      ForbiddenError
    )

    expect(accounts.requirePermission).toHaveBeenCalledWith("import:run")
    expect(read.findClientsCreatedAt).not.toHaveBeenCalled()
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("refuse un corps invalide (400) sans rien écrire", async () => {
    await expect(
      ImportsServicesImpl.transaction({ ...dto(), status: "paid" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("refuse un client sans prénom ni nom", async () => {
    await expect(
      ImportsServicesImpl.transaction(
        dto({
          client: {
            firstName: " ",
            lastName: "",
            gender: "male",
            createdAt: clientCreatedAt,
          },
        })
      )
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("refuse une date dans le futur", async () => {
    await expect(
      ImportsServicesImpl.transaction(
        dto({ createdAt: "2999-01-01T00:00:00.000Z" })
      )
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("écriture d'une transaction de la V1", () => {
  test("retrouve les liens par leur identité et écrit la transaction avec les dates de la V1", async () => {
    const result = await ImportsServicesImpl.transaction(dto())

    expect(read.findClientsCreatedAt).toHaveBeenCalledWith(
      new Date(clientCreatedAt)
    )
    expect(read.findEmployeesCreatedAt).toHaveBeenCalledWith(
      new Date(sellerCreatedAt)
    )
    expect(read.findPropertiesCreatedAt).toHaveBeenCalledWith(
      new Date(propertyCreatedAt)
    )
    expect(result).toEqual({
      status: "created",
      transactionId: "transaction-id",
      clientCreated: false,
      sellerCreated: false,
      audit: "created",
      warnings: [],
    })
    expect(written()).toMatchObject({
      client: { id: "client-id" },
      seller: { id: "seller-id" },
      transaction: {
        propertyId: "property-id",
        transactionTypeId: "type-id",
        commercialMode: "rental",
        status: "ongoing",
        keyCount: 2,
        keyNumber: "5049",
        invoiceNumber: null,
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
      },
    })
  })

  test("sans taxe, le prix de base est le total de la V1 ; la marge figée est à 0 % (la V1 n'en a pas)", async () => {
    await ImportsServicesImpl.transaction(dto({ sellingPrice: 85 }))

    expect(written()?.transaction).toMatchObject({
      basePrice: 85,
      total: 85,
      taxes: [],
      // Le type a une marge de 20 % de réduction : la copier fausserait le total de la V1.
      margin: { name: "Location LS", value: 0, operator: "increase" },
    })
  })

  test("avec des taxes, la base est le prix avant taxes et chaque taxe est un montant fixe", async () => {
    const result = await ImportsServicesImpl.transaction(
      dto({
        sellingPrice: 250,
        unitPrice: 150,
        taxes: [
          { name: "Prestige", rate: 50 },
          { name: "Piscine", rate: 50 },
        ],
      })
    )

    expect(written()?.transaction).toMatchObject({
      basePrice: 150,
      total: 250,
      taxes: [
        { name: "Prestige", type: "fixed", value: 50 },
        { name: "Piscine", type: "fixed", value: 50 },
      ],
    })
    expect(result.warnings).toEqual([])
  })

  test("un total qui ne tombe pas juste est gardé tel quel et signalé", async () => {
    const result = await ImportsServicesImpl.transaction(
      dto({
        sellingPrice: 300,
        unitPrice: 150,
        taxes: [{ name: "Piscine", rate: 50 }],
      })
    )

    expect(written()?.transaction).toMatchObject({ basePrice: 150, total: 300 })
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain("300 $")
  })

  test.each([
    ["cancelled", "terminated"],
    ["investigation", "investigation"],
    ["disappearance", "missing"],
    ["death", "deceased"],
    ["ongoing", "ongoing"],
  ] as const)("le statut %s de la V1 devient %s", async (v1, v2) => {
    await ImportsServicesImpl.transaction(dto({ status: v1 }))
    expect(written()?.transaction.status).toBe(v2)
  })

  test("le mode est celui du type : une vente reste une vente", async () => {
    read.findTransactionTypes.mockResolvedValue([
      { ...typeRow, name: "Ventes LS", commercialMode: "sale" },
    ])

    await ImportsServicesImpl.transaction(dto({ service: "Ventes LS" }))

    expect(written()?.transaction).toMatchObject({
      commercialMode: "sale",
      margin: { name: "Ventes LS" },
    })
  })

  test("une modification antérieure à la création est ramenée à la création", async () => {
    await ImportsServicesImpl.transaction(
      dto({ updatedAt: "2026-05-01T00:00:00.000Z" })
    )
    expect(written()?.transaction.updatedAt).toEqual(new Date(createdAt))
  })
})

describe("clés et facture", () => {
  test("0 clé devient 1 clé, signalée", async () => {
    const result = await ImportsServicesImpl.transaction(
      dto({ keyQuantity: 0 })
    )
    expect(written()?.transaction.keyCount).toBe(1)
    expect(result.warnings).toHaveLength(1)
  })

  test("une quantité aberrante (un numéro de clé saisi à la place) devient 1 clé, signalée", async () => {
    const result = await ImportsServicesImpl.transaction(
      dto({ keyQuantity: 1246 })
    )
    expect(written()?.transaction.keyCount).toBe(1)
    expect(result.warnings[0]).toContain("1246")
  })

  test("garde le numéro de clé de la V1 tel qu'il est, y compris « ? »", async () => {
    await ImportsServicesImpl.transaction(dto({ keyNumber: " ? " }))
    expect(written()?.transaction.keyNumber).toBe("?")
  })

  test("un numéro de clé vide devient « ? », signalé", async () => {
    const result = await ImportsServicesImpl.transaction(dto({ keyNumber: "" }))
    expect(written()?.transaction.keyNumber).toBe("?")
    expect(result.warnings).toHaveLength(1)
  })

  test("la facture vide est absente, sinon nettoyée des espaces", async () => {
    await ImportsServicesImpl.transaction(dto({ invoice: "   " }))
    expect(written()?.transaction.invoiceNumber).toBeNull()

    write.createTransaction.mockClear()
    await ImportsServicesImpl.transaction(dto({ invoice: "  + P " }))
    expect(written()?.transaction.invoiceNumber).toBe("+ P")
  })
})

describe("clients", () => {
  test("un client absent de la V2 est refusé : les clients se reprennent d'abord", async () => {
    read.findClientsCreatedAt.mockResolvedValue([])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toThrow(
      /importez d'abord les clients/
    )
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("deux clients créés à la même seconde se distinguent par leurs noms", async () => {
    read.findClientsCreatedAt.mockResolvedValue([
      { ...clientRow, id: "other", firstName: "Mitchell", lastName: "Crowne" },
      clientRow,
    ])

    await ImportsServicesImpl.transaction(dto())

    expect(written()?.client).toEqual({ id: "client-id" })
  })

  test("un client saisi dans un seul champ est une entreprise : créée si elle manque", async () => {
    read.findClientsCreatedAt.mockResolvedValue([])

    const result = await ImportsServicesImpl.transaction(
      dto({
        client: {
          firstName: "",
          lastName: "Pawnshop",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(result.clientCreated).toBe(true)
    expect(written()?.client).toEqual({
      create: expect.objectContaining({
        firstName: "Entreprise",
        lastName: "Pawnshop",
        gender: "male",
        createdAt: new Date(clientCreatedAt),
        updatedAt: new Date(clientCreatedAt),
      }),
    })
  })

  test("le nom d'une entreprise saisi dans le champ prénom passe au nom", async () => {
    read.findClientsCreatedAt.mockResolvedValue([])

    await ImportsServicesImpl.transaction(
      dto({
        client: {
          firstName: "The Town",
          lastName: "",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(written()?.client).toEqual({
      create: expect.objectContaining({
        firstName: "Entreprise",
        lastName: "The Town",
      }),
    })
  })

  test("« Entreprise Aéroport » ne répète pas le mot", async () => {
    read.findClientsCreatedAt.mockResolvedValue([])

    await ImportsServicesImpl.transaction(
      dto({
        client: {
          firstName: "Entreprise Aéroport",
          lastName: "",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(written()?.client).toEqual({
      create: expect.objectContaining({
        firstName: "Entreprise",
        lastName: "Aéroport",
      }),
    })
  })

  test("relancée, la reprise retrouve l'entreprise qu'elle a créée au lieu d'en créer une seconde", async () => {
    read.findClientsCreatedAt.mockResolvedValue([
      {
        ...clientRow,
        id: "company-id",
        firstName: "Entreprise",
        lastName: "Pawnshop",
      },
    ])

    const result = await ImportsServicesImpl.transaction(
      dto({
        client: {
          firstName: "",
          lastName: "Pawnshop",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(result.clientCreated).toBe(false)
    expect(written()?.client).toEqual({ id: "company-id" })
  })
})

describe("vendeurs", () => {
  const archived = {
    firstName: "Gadalero",
    lastName: "Makua",
    gender: "male" as const,
    createdAt: sellerCreatedAt,
    deletedAt: "2026-10-23T19:50:10.000Z",
  }

  test("un vendeur supprimé de la V1 devient une fiche archivée, sans compte, à la date de sa suppression", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([])

    const result = await ImportsServicesImpl.transaction(
      dto({ seller: archived })
    )

    expect(result.sellerCreated).toBe(true)
    expect(written()?.seller).toEqual({
      create: {
        firstName: "Gadalero",
        lastName: "Makua",
        gender: "male",
        createdAt: new Date(sellerCreatedAt),
        updatedAt: new Date("2026-10-23T19:50:10.000Z"),
        deletedAt: new Date("2026-10-23T19:50:10.000Z"),
      },
    })
  })

  test("relancée, la reprise retrouve la fiche archivée (archivées comprises)", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([
      {
        ...sellerRow,
        id: "archived-id",
        firstName: "Gadalero",
        lastName: "Makua",
        deletedAt: new Date("2026-10-23T19:50:10.000Z"),
      },
    ])

    const result = await ImportsServicesImpl.transaction(
      dto({ seller: archived })
    )

    expect(result.sellerCreated).toBe(false)
    expect(written()?.seller).toEqual({ id: "archived-id" })
  })

  test("un vendeur actif de la V1 absent de la V2 est refusé : les employés se reprennent d'abord", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toThrow(
      /importez d'abord les employés/
    )
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("deux fiches au même nom et à la même seconde : refus plutôt qu'un choix au hasard", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([
      sellerRow,
      { ...sellerRow, id: "twin-id" },
    ])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toThrow(
      /ambiguë/
    )
  })
})

describe("biens et types", () => {
  test("le nom du bien de la V2 est composé du bien et de sa variante", async () => {
    read.findPropertiesCreatedAt.mockResolvedValue([
      { id: "blackroom-id", name: "Moyen Vide - blackroom med - Noir" },
      { id: "other-id", name: "Autre" },
    ])

    await ImportsServicesImpl.transaction(
      dto({
        property: {
          name: "Moyen Vide - blackroom med",
          variantName: "Noir",
          createdAt: propertyCreatedAt,
        },
      })
    )

    expect(written()?.transaction.propertyId).toBe("blackroom-id")
  })

  test("une variante qui répète le nom du bien ne le double pas", async () => {
    read.findPropertiesCreatedAt.mockResolvedValue([
      { id: "appart-id", name: "Appart Moyen Vide" },
    ])

    await ImportsServicesImpl.transaction(
      dto({
        property: {
          name: "Appart Moyen",
          variantName: "Appart Moyen Vide",
          createdAt: propertyCreatedAt,
        },
      })
    )

    expect(written()?.transaction.propertyId).toBe("appart-id")
  })

  test("un bien qui n'a pas été repris est refusé (variante supprimée de la V1)", async () => {
    read.findPropertiesCreatedAt.mockResolvedValue([])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toThrow(
      /Bien « Eli House » introuvable/
    )
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("un service sans type de transaction est refusé", async () => {
    await expect(
      ImportsServicesImpl.transaction(dto({ service: "Location Favelas" }))
    ).rejects.toThrow(/Location Favelas/)
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("le type se retrouve sans tenir compte de la casse", async () => {
    await ImportsServicesImpl.transaction(dto({ service: "location ls" }))
    expect(written()?.transaction.transactionTypeId).toBe("type-id")
  })

  test("les refus sont des BadRequest (400) : l'outil passe à la ligne suivante", async () => {
    read.findPropertiesCreatedAt.mockResolvedValue([])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toBeInstanceOf(
      BadRequest
    )
  })
})

describe("relance, essai à blanc et suivi des revenus", () => {
  test("une transaction déjà reprise n'est pas réécrite", async () => {
    read.findTransaction.mockResolvedValue({ ...savedRow, id: "already-id" })

    const result = await ImportsServicesImpl.transaction(dto())

    expect(read.findTransaction).toHaveBeenCalledWith({
      clientId: "client-id",
      propertyId: "property-id",
      transactionTypeId: "type-id",
      createdAt: new Date(createdAt),
    })
    expect(result).toEqual({
      status: "existing",
      transactionId: "already-id",
      clientCreated: false,
      sellerCreated: false,
      audit: "created",
      warnings: [],
    })
    expect(write.createTransaction).not.toHaveBeenCalled()
  })

  test("avec une fiche à créer, aucune transaction ne peut exister : pas de recherche", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([])

    await ImportsServicesImpl.transaction(
      dto({
        seller: {
          firstName: "Gadalero",
          lastName: "Makua",
          gender: "male",
          createdAt: sellerCreatedAt,
          deletedAt: "2026-10-23T19:50:10.000Z",
        },
      })
    )

    expect(read.findTransaction).not.toHaveBeenCalled()
  })

  test("l'essai à blanc résout tout, signale, et n'écrit rien", async () => {
    read.findClientsCreatedAt.mockResolvedValue([])

    const result = await ImportsServicesImpl.transaction(
      dto({
        dryRun: true,
        keyQuantity: 0,
        client: {
          firstName: "",
          lastName: "IRS",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(result).toMatchObject({
      status: "ready",
      transactionId: null,
      clientCreated: true,
      sellerCreated: false,
      audit: null,
    })
    expect(result.warnings).toHaveLength(1)
    expect(write.createTransaction).not.toHaveBeenCalled()
    expect(write.upsertTransactionJournal).not.toHaveBeenCalled()
  })

  test("un contrat terminé est suivi jusqu'à la dernière modification de la V1", async () => {
    await ImportsServicesImpl.transaction(dto({ status: "cancelled" }))
    const row = {} as TransactionsSqlInfer

    written()?.track(row)

    expect(stats.trackingRow).toHaveBeenCalledWith(
      row,
      null,
      new Date(updatedAt)
    )
  })

  test("un contrat en cours court jusqu'à maintenant", async () => {
    const before = Date.now()
    await ImportsServicesImpl.transaction(dto({ status: "ongoing" }))
    const row = {} as TransactionsSqlInfer

    written()?.track(row)

    const now = stats.trackingRow.mock.calls[0]?.[2] as Date
    expect(now.getTime()).toBeGreaterThanOrEqual(before)
    expect(now.getTime()).toBeLessThanOrEqual(Date.now())
  })
})

describe("journal d'audit de la transaction", () => {
  // La ligne que le repository écrit avec la transaction : la fonction `journal` reçoit la ligne que la base vient de rendre.
  function journalOf(row = savedRow) {
    return written()?.journal(row)
  }

  test("l'ajout est inscrit : le vendeur en est l'auteur, la date de création de la transaction en est la date", async () => {
    await ImportsServicesImpl.transaction(dto())

    expect(journalOf()).toEqual({
      authorId: "seller-id",
      action: "transaction.created",
      resource: "transaction",
      category: "rental",
      targetId: "transaction-id",
      // Comme l'ajout dans l'application : la cible figée est le bien, le client est dans la saisie et la recherche.
      targetLabel: "Eli House",
      searchText: "eli house mitch crown 5049",
      batchId: null,
      createdAt: new Date(createdAt),
      data: {
        v: 1,
        input: {
          clientId: { id: "client-id", label: "Mitch Crown" },
          propertyId: { id: "property-id", label: "Eli House" },
          transactionTypeId: { id: "type-id", label: "Location LS" },
          status: "ongoing",
          keyCount: 2,
          keyNumber: "5049",
          basePrice: 85,
          total: 85,
        },
        context: { commercialMode: "rental" },
      },
    })
  })

  test("l'auteur est le vendeur de la ligne écrite : la fiche archivée qui vient d'être créée l'est aussi", async () => {
    read.findEmployeesCreatedAt.mockResolvedValue([])
    await ImportsServicesImpl.transaction(
      dto({
        seller: {
          firstName: "Gadalero",
          lastName: "Makua",
          gender: "male",
          createdAt: sellerCreatedAt,
          deletedAt: "2026-10-23T19:50:10.000Z",
        },
      })
    )

    expect(
      journalOf({ ...savedRow, sellerId: "new-seller-id" })?.authorId
    ).toBe("new-seller-id")
  })

  test("la date est celle de la V1, pas celle de la reprise", async () => {
    await ImportsServicesImpl.transaction(dto())

    expect(journalOf()?.createdAt).toEqual(new Date(createdAt))
    expect(journalOf()?.createdAt).not.toEqual(new Date(updatedAt))
  })

  test("une vente est rangée en « vente »", async () => {
    read.findTransactionTypes.mockResolvedValue([
      { ...typeRow, name: "Ventes LS", commercialMode: "sale" },
    ])
    await ImportsServicesImpl.transaction(dto({ service: "Ventes LS" }))

    expect(
      journalOf({
        ...savedRow,
        commercialMode: "sale",
        margin: { name: "Ventes LS", value: 0, operator: "increase" },
      })
    ).toMatchObject({
      category: "sale",
      data: { context: { commercialMode: "sale" } },
    })
  })

  test("le client est nommé comme en base, pas comme la V1 l'a saisi", async () => {
    await ImportsServicesImpl.transaction(
      dto({
        client: {
          firstName: "MITCH",
          lastName: "crown",
          gender: "male",
          createdAt: clientCreatedAt,
        },
      })
    )

    expect(journalOf()?.data?.input?.clientId).toEqual({
      id: "client-id",
      label: "Mitch Crown",
    })
  })

  test("les taxes et la facture sont dans la saisie", async () => {
    await ImportsServicesImpl.transaction(dto({ invoice: "+ P" }))

    const row = {
      ...savedRow,
      invoiceNumber: "+ P",
      basePrice: 150,
      total: 200,
      taxes: [{ name: "Piscine", type: "fixed" as const, value: 50 }],
    }
    expect(journalOf(row)?.data?.input).toMatchObject({
      invoiceNumber: "+ P",
      taxes: [{ name: "Piscine", type: "fixed", value: 50 }],
    })
    expect(journalOf(row)?.searchText).toContain("+ p")
  })

  describe("une transaction déjà reprise", () => {
    const already = {
      ...savedRow,
      id: "already-id",
      sellerId: "base-seller-id",
    }

    beforeEach(() => {
      read.findTransaction.mockResolvedValue(already)
    })

    test("n'est pas réécrite, mais sa ligne du journal est créée quand elle manque", async () => {
      write.upsertTransactionJournal.mockResolvedValue("created")

      const result = await ImportsServicesImpl.transaction(dto())

      expect(result).toMatchObject({ status: "existing", audit: "created" })
      expect(write.createTransaction).not.toHaveBeenCalled()
      expect(write.upsertTransactionJournal).toHaveBeenCalledTimes(1)
    })

    test("sa ligne du journal existante est mise à jour", async () => {
      write.upsertTransactionJournal.mockResolvedValue("updated")

      const result = await ImportsServicesImpl.transaction(dto())

      expect(result).toMatchObject({ status: "existing", audit: "updated" })
    })

    test("la ligne est faite d'après la transaction en base : son vendeur, sa date de création", async () => {
      await ImportsServicesImpl.transaction(dto())

      expect(write.upsertTransactionJournal).toHaveBeenCalledWith(
        expect.objectContaining({
          authorId: "base-seller-id",
          action: "transaction.created",
          targetId: "already-id",
          createdAt: new Date(createdAt),
        })
      )
    })

    test("l'essai à blanc n'écrit rien, pas même le journal", async () => {
      const result = await ImportsServicesImpl.transaction(
        dto({ dryRun: true })
      )

      expect(result).toMatchObject({ status: "existing", audit: null })
      expect(write.upsertTransactionJournal).not.toHaveBeenCalled()
    })
  })

  test("une transaction refusée n'écrit aucune ligne du journal", async () => {
    read.findPropertiesCreatedAt.mockResolvedValue([])

    await expect(ImportsServicesImpl.transaction(dto())).rejects.toBeInstanceOf(
      BadRequest
    )

    expect(write.createTransaction).not.toHaveBeenCalled()
    expect(write.upsertTransactionJournal).not.toHaveBeenCalled()
  })
})
