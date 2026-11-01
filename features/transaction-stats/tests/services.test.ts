// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInfer,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors"

import { TransactionStatsReadRepositoriesImpl } from "../repositories/read"
import { TransactionStatsWriteRepositoriesImpl } from "../repositories/write"
import { TransactionStatsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  TransactionStatsReadRepositoriesImpl: { findWithoutStats: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  TransactionStatsWriteRepositoriesImpl: { insertMany: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(TransactionStatsReadRepositoriesImpl)
const write = vi.mocked(TransactionStatsWriteRepositoriesImpl)

const DAY = 24 * 60 * 60 * 1000
const CREATED = new Date("2026-10-01T10:00:00Z")

function transactionRow(
  overrides: Partial<TransactionsSqlInfer> = {}
): TransactionsSqlInfer {
  return {
    id: "transaction-1",
    clientId: "client-1",
    propertyId: "property-1",
    sellerId: "seller-1",
    transactionTypeId: "type-1",
    commercialMode: "rental",
    status: "ongoing",
    keyCount: 1,
    keyNumber: "12",
    invoiceNumber: null,
    basePrice: 800,
    margin: { name: "Location LS", value: 0, operator: "increase" },
    taxes: [],
    total: 1000,
    createdAt: CREATED,
    updatedAt: CREATED,
    deletedAt: null,
    ...overrides,
  }
}

// Les lignes passées au repository par le seul appel d'insertion.
function insertedRows() {
  expect(write.insertMany).toHaveBeenCalledTimes(1)
  return write.insertMany.mock.calls[0][0]
}

beforeEach(() => {
  vi.resetAllMocks()
  write.insertMany.mockImplementation(async (rows) => rows.length)
})

describe("populate", () => {
  test("une location en cours : les copies, aucune fin, et le premier jour est dû", async () => {
    read.findWithoutStats.mockResolvedValue([transactionRow()])

    // Quatre jours entiers et quelques heures après la création.
    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + 4 * DAY + 5 * 60 * 60 * 1000)
    )

    expect(insertedRows()).toEqual([
      {
        transactionId: "transaction-1",
        basePrice: 800,
        total: 1000,
        commercialMode: "rental",
        transactionTypeId: "type-1",
        sellerId: "seller-1",
        clientId: "client-1",
        propertyId: "property-1",
        startedAt: CREATED,
        endedAt: null,
        elapsedDays: 4,
        accumulatedTotal: 5000,
      },
    ])
  })

  test("créée à l'instant : zéro jour écoulé, mais un jour dû", async () => {
    read.findWithoutStats.mockResolvedValue([transactionRow()])

    await TransactionStatsServicesImpl.populate(CREATED)

    expect(insertedRows()[0]).toMatchObject({
      elapsedDays: 0,
      accumulatedTotal: 1000,
    })
  })

  test("un jour se compte par tranche de 24 h entière", async () => {
    read.findWithoutStats.mockResolvedValue([transactionRow()])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + DAY - 1)
    )

    expect(insertedRows()[0]).toMatchObject({ elapsedDays: 0 })
  })

  test("une transaction supprimée prend fin à sa suppression, les jours d'après ne comptent pas", async () => {
    const deletedAt = new Date(CREATED.getTime() + 2 * DAY + 1000)
    read.findWithoutStats.mockResolvedValue([transactionRow({ deletedAt })])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + 30 * DAY)
    )

    expect(insertedRows()[0]).toMatchObject({
      endedAt: deletedAt,
      elapsedDays: 2,
      accumulatedTotal: 3000,
    })
  })

  test.each(["terminated", "search", "missing", "deceased"] as const)(
    "le statut « %s » met fin au contrat à la dernière modification",
    async (status) => {
      const updatedAt = new Date(CREATED.getTime() + 3 * DAY)
      read.findWithoutStats.mockResolvedValue([
        transactionRow({ status, updatedAt }),
      ])

      await TransactionStatsServicesImpl.populate(
        new Date(CREATED.getTime() + 30 * DAY)
      )

      expect(insertedRows()[0]).toMatchObject({
        endedAt: updatedAt,
        elapsedDays: 3,
        accumulatedTotal: 4000,
      })
    }
  )

  test("un contrat « En cours » modifié depuis (clés, facture) court toujours", async () => {
    read.findWithoutStats.mockResolvedValue([
      transactionRow({ updatedAt: new Date(CREATED.getTime() + DAY) }),
    ])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + 10 * DAY)
    )

    expect(insertedRows()[0]).toMatchObject({
      endedAt: null,
      elapsedDays: 10,
    })
  })

  test("supprimée alors qu'elle n'était plus « En cours » : la suppression fait foi", async () => {
    const deletedAt = new Date(CREATED.getTime() + 5 * DAY)
    read.findWithoutStats.mockResolvedValue([
      transactionRow({
        status: "terminated",
        updatedAt: new Date(CREATED.getTime() + 2 * DAY),
        deletedAt,
      }),
    ])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + 30 * DAY)
    )

    expect(insertedRows()[0]).toMatchObject({
      endedAt: deletedAt,
      elapsedDays: 5,
    })
  })

  test("une vente n'a pas de cumul, quel que soit le temps écoulé", async () => {
    read.findWithoutStats.mockResolvedValue([
      transactionRow({ commercialMode: "sale", total: 250_000 }),
    ])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + 20 * DAY)
    )

    expect(insertedRows()[0]).toMatchObject({
      commercialMode: "sale",
      total: 250_000,
      elapsedDays: 20,
      accumulatedTotal: null,
    })
  })

  test("la fin n'est jamais avant le début", async () => {
    read.findWithoutStats.mockResolvedValue([
      transactionRow({
        status: "terminated",
        updatedAt: new Date(CREATED.getTime() - DAY),
      }),
    ])

    await TransactionStatsServicesImpl.populate(
      new Date(CREATED.getTime() + DAY)
    )

    expect(insertedRows()[0]).toMatchObject({
      endedAt: CREATED,
      elapsedDays: 0,
    })
  })

  test("insère par lots et additionne les lignes créées", async () => {
    read.findWithoutStats.mockResolvedValue(
      Array.from({ length: 1200 }, (_, index) =>
        transactionRow({ id: `transaction-${index}` })
      )
    )

    const created = await TransactionStatsServicesImpl.populate(CREATED)

    expect(created).toBe(1200)
    expect(write.insertMany.mock.calls.map(([rows]) => rows.length)).toEqual([
      500, 500, 200,
    ])
  })

  test("sans transaction à suivre : rien n'est inséré", async () => {
    read.findWithoutStats.mockResolvedValue([])

    await expect(TransactionStatsServicesImpl.populate()).resolves.toBe(0)

    expect(write.insertMany).not.toHaveBeenCalled()
  })

  test("renvoie le nombre de lignes réellement créées, pas celui des lignes proposées", async () => {
    read.findWithoutStats.mockResolvedValue([
      transactionRow({ id: "a" }),
      transactionRow({ id: "b" }),
    ])
    // Une autre exécution a suivi `b` entre-temps : l'insertion l'ignore.
    write.insertMany.mockResolvedValue(1)

    await expect(TransactionStatsServicesImpl.populate()).resolves.toBe(1)
  })
})

describe("populateInBackground", () => {
  test("exige la permission réservée au système, avant de planifier quoi que ce soit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("transaction-stats:populate")
    )
    const schedule = vi.fn()

    await expect(
      TransactionStatsServicesImpl.populateInBackground(schedule)
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "transaction-stats:populate"
    )
    expect(schedule).not.toHaveBeenCalled()
    expect(read.findWithoutStats).not.toHaveBeenCalled()
  })

  test("sans session, rien n'est planifié non plus", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    const schedule = vi.fn()

    await expect(
      TransactionStatsServicesImpl.populateInBackground(schedule)
    ).rejects.toBeInstanceOf(UnauthenticatedError)

    expect(schedule).not.toHaveBeenCalled()
  })

  test("accepte la demande sans attendre le peuplement, qui ne tourne que lorsque la tâche est lancée", async () => {
    read.findWithoutStats.mockResolvedValue([transactionRow()])
    const schedule = vi.fn()

    const accepted =
      await TransactionStatsServicesImpl.populateInBackground(schedule)

    expect(accepted).toEqual({
      status: "accepted",
      acceptedAt: expect.any(Date),
    })
    expect(schedule).toHaveBeenCalledTimes(1)
    // La réponse est prête : le peuplement n'a pas commencé.
    expect(read.findWithoutStats).not.toHaveBeenCalled()
    expect(write.insertMany).not.toHaveBeenCalled()

    await schedule.mock.calls[0][0]()

    expect(write.insertMany).toHaveBeenCalledTimes(1)
  })

  test("journalise le nombre de lignes créées à la fin", async () => {
    read.findWithoutStats.mockResolvedValue([
      transactionRow({ id: "a" }),
      transactionRow({ id: "b" }),
    ])
    const info = vi.spyOn(console, "info").mockImplementation(() => {})
    const schedule = vi.fn()
    await TransactionStatsServicesImpl.populateInBackground(schedule)

    await schedule.mock.calls[0][0]()

    expect(info).toHaveBeenCalledWith(expect.stringContaining("2 ligne(s)"))
  })

  test("un échec du travail est journalisé, la tâche ne lève pas (plus personne ne l'attend)", async () => {
    const failure = new Error("base injoignable")
    read.findWithoutStats.mockRejectedValue(failure)
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const schedule = vi.fn()
    await TransactionStatsServicesImpl.populateInBackground(schedule)

    await expect(schedule.mock.calls[0][0]()).resolves.toBeUndefined()

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("Peuplement échoué"),
      failure
    )
  })
})

// La ligne de suivi qu'une transaction avait déjà (celle de `transactionRow()`, créée avec elle).
function statsRow(
  overrides: Partial<TransactionStatsSqlInfer> = {}
): TransactionStatsSqlInfer {
  return {
    transactionId: "transaction-1",
    basePrice: 800,
    total: 1000,
    commercialMode: "rental",
    transactionTypeId: "type-1",
    sellerId: "seller-1",
    clientId: "client-1",
    propertyId: "property-1",
    startedAt: CREATED,
    endedAt: null,
    elapsedDays: 0,
    accumulatedTotal: 1000,
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  }
}

describe("trackingRow", () => {
  const { trackingRow } = TransactionStatsServicesImpl

  test("une transaction qui vient d'être créée « En cours » : les copies, aucune fin, un jour dû", () => {
    expect(trackingRow(transactionRow(), null, CREATED)).toEqual({
      transactionId: "transaction-1",
      basePrice: 800,
      total: 1000,
      commercialMode: "rental",
      transactionTypeId: "type-1",
      sellerId: "seller-1",
      clientId: "client-1",
      propertyId: "property-1",
      startedAt: CREATED,
      endedAt: null,
      elapsedDays: 0,
      accumulatedTotal: 1000,
    })
  })

  test("créée avec un autre statut : le contrat prend fin tout de suite", () => {
    const now = new Date(CREATED.getTime() + 1000)
    expect(
      trackingRow(transactionRow({ status: "terminated" }), null, now)
    ).toMatchObject({ endedAt: now, elapsedDays: 0, accumulatedTotal: 1000 })
  })

  test("le passage à un autre statut que « En cours » y met fin à l'instant du changement", () => {
    const now = new Date(CREATED.getTime() + 3 * DAY + 60_000)
    expect(
      trackingRow(transactionRow({ status: "search" }), statsRow(), now)
    ).toMatchObject({
      endedAt: now,
      elapsedDays: 3,
      accumulatedTotal: 4000,
    })
  })

  test("un contrat déjà terminé garde sa date de fin quand le statut change encore", () => {
    const endedAt = new Date(CREATED.getTime() + 2 * DAY)
    expect(
      trackingRow(
        transactionRow({ status: "missing" }),
        statsRow({ endedAt, elapsedDays: 2, accumulatedTotal: 3000 }),
        new Date(CREATED.getTime() + 9 * DAY)
      )
    ).toMatchObject({ endedAt, elapsedDays: 2, accumulatedTotal: 3000 })
  })

  test("un retour à « En cours » efface la fin : le contrat court de nouveau depuis son début", () => {
    expect(
      trackingRow(
        transactionRow({ status: "ongoing" }),
        statsRow({
          endedAt: new Date(CREATED.getTime() + 2 * DAY),
          elapsedDays: 2,
          accumulatedTotal: 3000,
        }),
        new Date(CREATED.getTime() + 6 * DAY)
      )
    ).toMatchObject({ endedAt: null, elapsedDays: 6, accumulatedTotal: 7000 })
  })

  test("la suppression d'un contrat qui court y met fin à la date de suppression", () => {
    const deletedAt = new Date(CREATED.getTime() + 4 * DAY + 1000)
    expect(
      trackingRow(
        transactionRow({ deletedAt }),
        statsRow(),
        new Date(CREATED.getTime() + 30 * DAY)
      )
    ).toMatchObject({
      endedAt: deletedAt,
      elapsedDays: 4,
      accumulatedTotal: 5000,
    })
  })

  test("supprimer un contrat déjà terminé ne déplace pas sa fin", () => {
    const endedAt = new Date(CREATED.getTime() + 2 * DAY)
    expect(
      trackingRow(
        transactionRow({
          status: "terminated",
          deletedAt: new Date(CREATED.getTime() + 8 * DAY),
        }),
        statsRow({ endedAt, elapsedDays: 2, accumulatedTotal: 3000 }),
        new Date(CREATED.getTime() + 8 * DAY)
      )
    ).toMatchObject({ endedAt, elapsedDays: 2 })
  })

  test("une transaction sans ligne de suivi en reçoit une à sa suppression", () => {
    const deletedAt = new Date(CREATED.getTime() + DAY)
    expect(
      trackingRow(transactionRow({ deletedAt }), null, deletedAt)
    ).toMatchObject({ endedAt: deletedAt, elapsedDays: 1 })
  })

  test("une vente n'a pas de cumul", () => {
    expect(
      trackingRow(
        transactionRow({ commercialMode: "sale", total: 250_000 }),
        null,
        new Date(CREATED.getTime() + 5 * DAY)
      )
    ).toMatchObject({
      commercialMode: "sale",
      total: 250_000,
      elapsedDays: 5,
      accumulatedTotal: null,
    })
  })

  test("la fin n'est jamais avant le début (horloge du serveur en retard sur celle de la base)", () => {
    const now = new Date(CREATED.getTime() - 5000)
    expect(
      trackingRow(transactionRow({ status: "terminated" }), null, now)
    ).toMatchObject({ endedAt: CREATED, elapsedDays: 0 })
  })
})
