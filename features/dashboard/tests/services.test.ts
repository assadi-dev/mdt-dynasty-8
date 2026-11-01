// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import type { ContractRow, TransactionTypeRow } from "../entities/repository"
import { DashboardReadRepositoriesImpl } from "../repositories/read"
import { DashboardServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn(), requirePermission: vi.fn() },
}))
// `hasPermission` est une règle pure (la liste contient la clé) : le service réel entraînerait la base.
vi.mock("@/features/roles/services", () => ({
  RolesServicesImpl: {
    hasPermission: (granted: readonly string[], required: string) =>
      granted.includes(required),
  },
}))
vi.mock("../repositories/read", () => ({
  DashboardReadRepositoriesImpl: {
    findContracts: vi.fn(),
    findTransactionTypes: vi.fn(),
    countClients: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(DashboardReadRepositoriesImpl)

// Mercredi 4 novembre 2026, 10 h (heure locale : les bornes du service sont locales). La semaine commence le
// lundi 2 novembre, le mois le 1er.
const d = (month: number, day: number, hour = 0, minute = 0) =>
  new Date(2026, month - 1, day, hour, minute)
const NOW = d(11, 4, 10)
// Sans `from` ni `to`, aucun contrat n'est écarté.
const NO_PERIOD = { from: null, to: null }

function userWith(
  permissions: string[],
  overrides: Partial<CurrentUser> = {}
): CurrentUser {
  return {
    id: "user-1",
    name: "Dominic Weston",
    email: "dominic.weston@dynasty8.us",
    employeeId: "employee-1",
    role: {
      id: "role-1",
      name: "Employé",
      level: 3,
      kind: "default",
      permissions,
    },
    ...overrides,
  } as CurrentUser
}

function contract(overrides: Partial<ContractRow> = {}): ContractRow {
  return {
    transactionTypeId: "type-ls",
    commercialMode: "rental",
    total: 100,
    startedAt: d(10, 26, 9),
    endedAt: null,
    clientId: "client-1",
    ...overrides,
  }
}

const TYPES: TransactionTypeRow[] = [
  {
    id: "type-ls",
    name: "Location LS",
    commercialMode: "rental",
    deletedAt: null,
  },
  {
    id: "type-lv",
    name: "Location LV",
    commercialMode: "rental",
    deletedAt: null,
  },
  {
    id: "type-sale",
    name: "Ventes LS",
    commercialMode: "sale",
    deletedAt: null,
  },
]

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requireUser.mockResolvedValue(userWith([]))
  read.findContracts.mockResolvedValue([])
  read.findTransactionTypes.mockResolvedValue(TYPES)
  read.countClients.mockResolvedValue({ total: 0, atSince: 0 })
})

describe("accès et périmètre", () => {
  test("session seulement : aucune permission de ressource n'est exigée", async () => {
    await DashboardServicesImpl.kpis({}, NOW)

    expect(accounts.requireUser).toHaveBeenCalledTimes(1)
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("sans session : refusé avant toute lecture", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    await expect(DashboardServicesImpl.kpis({}, NOW)).rejects.toBeInstanceOf(
      UnauthenticatedError
    )

    expect(read.findContracts).not.toHaveBeenCalled()
    expect(read.findTransactionTypes).not.toHaveBeenCalled()
  })

  test("sans « stats équipe », l'employé ne voit que ses propres ventes", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith(["dashboard:read", "client:read"])
    )

    await DashboardServicesImpl.kpis({}, NOW)

    expect(read.findContracts).toHaveBeenCalledWith(
      { kind: "own", sellerId: "employee-1" },
      NO_PERIOD
    )
    expect(read.countClients).not.toHaveBeenCalled()
  })

  test("avec `dashboard:read-team-stats`, le périmètre est l'agence entière", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith(["dashboard:read-team-stats"])
    )

    await DashboardServicesImpl.kpis({}, NOW)

    expect(read.findContracts).toHaveBeenCalledWith({ kind: "team" }, NO_PERIOD)
    // Les clients de l'agence : celui de la table, à la date de début de semaine.
    expect(read.countClients).toHaveBeenCalledWith(d(11, 2))
  })

  test("un compte sans rôle ni fiche employé : accès, mais rien à voir", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith([], { role: null, employeeId: null })
    )

    const kpis = await DashboardServicesImpl.kpis({}, NOW)

    expect(read.findContracts).toHaveBeenCalledWith(
      { kind: "own", sellerId: null },
      NO_PERIOD
    )
    expect(kpis.summary.revenue.total).toBe(0)
  })
})

describe("revenu total et évolution de la semaine", () => {
  // A : location en cours depuis le lundi 26/10 à 9 h, 100 $/jour → payée 10 fois (26/10 … 4/11 à 9 h).
  // B : vente de 50 000 $ le 3/11. C : location terminée le 22/10 à 20 h après trois paiements de 200 $.
  // D : location commencée le 2/11 à 14 h, 30 $/jour → payée deux fois (2/11 et 3/11).
  const contracts = [
    contract(),
    contract({
      transactionTypeId: "type-sale",
      commercialMode: "sale",
      total: 50_000,
      startedAt: d(11, 3, 12),
      clientId: "client-2",
    }),
    contract({
      total: 200,
      startedAt: d(10, 20, 8),
      endedAt: d(10, 22, 20),
      clientId: "client-3",
    }),
    contract({
      transactionTypeId: "type-lv",
      total: 30,
      startedAt: d(11, 2, 14),
      clientId: "client-4",
    }),
  ]

  test("le total additionne les jours dus de chaque location (le premier compris) et chaque vente", async () => {
    read.findContracts.mockResolvedValue(contracts)

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    // 1 000 (A) + 50 000 (B) + 600 (C) + 60 (D)
    expect(summary.revenue.total).toBe(51_660)
  })

  test("l'évolution est ce qui a été payé depuis le lundi, rapporté au total d'avant", async () => {
    read.findContracts.mockResolvedValue(contracts)

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    // Depuis le 2/11 à minuit : 300 (A : 2, 3 et 4/11) + 50 000 (B) + 60 (D). C n'y est pas.
    expect(summary.revenue.deltaAmount).toBe(50_360)
    expect(summary.revenue.deltaRate).toBeCloseTo(50_360 / 1_300, 6)
    expect(summary.revenue.since).toBe("2026-11-02")
  })

  test("locations et ventes : tous les contrats du périmètre retenus, par mode", async () => {
    read.findContracts.mockResolvedValue(contracts)

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    // A, C et D sont des locations (la fin de C n'y change rien) ; B est la seule vente.
    expect(summary.rentals).toBe(3)
    expect(summary.sales).toBe(1)
  })

  test("le premier jour est dû : une location créée à l'instant rapporte déjà son total", async () => {
    read.findContracts.mockResolvedValue([
      contract({ startedAt: NOW, total: 80 }),
    ])

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(summary.revenue.total).toBe(80)
  })

  test("un contrat commencé dans le futur ne compte pas encore", async () => {
    read.findContracts.mockResolvedValue([contract({ startedAt: d(11, 5, 9) })])

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(summary.revenue.total).toBe(0)
  })

  test("rien d'avant la semaine : l'évolution est nulle, sans diviser par zéro", async () => {
    read.findContracts.mockResolvedValue([
      contract({
        commercialMode: "sale",
        transactionTypeId: "type-sale",
        total: 900,
        startedAt: d(11, 3),
      }),
    ])

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(summary.revenue.total).toBe(900)
    expect(summary.revenue.deltaAmount).toBe(900)
    expect(summary.revenue.deltaRate).toBe(0)
  })
})

describe("chiffre d'affaires par type", () => {
  test("une entrée par type, dans l'ordre du repository, y compris ceux à 0", async () => {
    read.findContracts.mockResolvedValue([
      contract(),
      contract({
        transactionTypeId: "type-sale",
        commercialMode: "sale",
        total: 50_000,
        startedAt: d(11, 3, 12),
      }),
      contract({
        transactionTypeId: "type-lv",
        total: 30,
        startedAt: d(11, 2, 14),
      }),
    ])

    const { revenueByTransactionType } = await DashboardServicesImpl.kpis(
      {},
      NOW
    )

    // A : dix paiements de 100 (26/10 … 4/11 à 9 h). D : 2 × 30. B : une vente.
    expect(revenueByTransactionType.types).toEqual([
      {
        transactionTypeId: "type-ls",
        name: "Location LS",
        commercialMode: "rental",
        amount: 1000,
      },
      {
        transactionTypeId: "type-lv",
        name: "Location LV",
        commercialMode: "rental",
        amount: 60,
      },
      {
        transactionTypeId: "type-sale",
        name: "Ventes LS",
        commercialMode: "sale",
        amount: 50_000,
      },
    ])
  })

  test("une location arrêtée ne rapporte que jusqu'à sa fin", async () => {
    read.findContracts.mockResolvedValue([
      contract({ startedAt: d(10, 30, 9), endedAt: d(11, 2, 12) }),
    ])

    const { revenueByTransactionType } = await DashboardServicesImpl.kpis(
      {},
      NOW
    )

    // Paiements du 30/10, 31/10, 1/11 et 2/11 à 9 h ; ceux des 3 et 4/11 tombent après la fin.
    expect(revenueByTransactionType.types[0].amount).toBe(400)
  })

  test("un type sans contrat retenu reste dans la liste, à 0", async () => {
    read.findContracts.mockResolvedValue([])

    const { revenueByTransactionType } = await DashboardServicesImpl.kpis(
      {},
      NOW
    )

    expect(revenueByTransactionType.types.map((type) => type.amount)).toEqual([
      0, 0, 0,
    ])
  })

  test("un type supprimé n'apparaît que s'il a rapporté quelque chose ce mois-ci", async () => {
    read.findTransactionTypes.mockResolvedValue([
      ...TYPES,
      {
        id: "type-old",
        name: "Ancienne location",
        commercialMode: "rental",
        deletedAt: d(10, 1),
      },
      {
        id: "type-old-paid",
        name: "Ancienne vente",
        commercialMode: "sale",
        deletedAt: d(10, 1),
      },
    ])
    read.findContracts.mockResolvedValue([
      contract({
        transactionTypeId: "type-old-paid",
        commercialMode: "sale",
        total: 5_000,
        startedAt: d(11, 3),
      }),
    ])

    const { revenueByTransactionType } = await DashboardServicesImpl.kpis(
      {},
      NOW
    )

    const ids = revenueByTransactionType.types.map(
      (type) => type.transactionTypeId
    )
    expect(ids).toContain("type-old-paid")
    expect(ids).not.toContain("type-old")
  })
})

describe("clients", () => {
  test("agence entière : le total et la croissance depuis le lundi, lus dans la table", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith(["dashboard:read-team-stats"])
    )
    read.countClients.mockResolvedValue({ total: 667, atSince: 650 })

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(summary.clients.total).toBe(667)
    expect(summary.clients.deltaRate).toBeCloseTo(17 / 650, 6)
  })

  test("agence sans client à l'ouverture de la semaine : croissance nulle", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith(["dashboard:read-team-stats"])
    )
    read.countClients.mockResolvedValue({ total: 3, atSince: 0 })

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(summary.clients.deltaRate).toBe(0)
  })

  test("agence entière avec une période : les clients des contrats retenus, plus la table", async () => {
    accounts.requireUser.mockResolvedValue(
      userWith(["dashboard:read-team-stats"])
    )
    read.findContracts.mockResolvedValue([
      contract({ clientId: "a", startedAt: d(10, 1) }),
      contract({ clientId: "a", startedAt: d(11, 3) }),
    ])

    const { summary } = await DashboardServicesImpl.kpis(
      { from: "2026-10-01" },
      NOW
    )

    expect(read.countClients).not.toHaveBeenCalled()
    expect(summary.clients.total).toBe(1)
  })

  test("employé : les clients de ses propres contrats, comptés une fois chacun", async () => {
    read.findContracts.mockResolvedValue([
      contract({ clientId: "a", startedAt: d(10, 1) }),
      contract({ clientId: "a", startedAt: d(11, 3) }),
      contract({ clientId: "b", startedAt: d(10, 15) }),
      contract({ clientId: "c", startedAt: d(11, 3) }),
    ])

    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    // 3 clients (a, b, c) dont 2 (a, b) avant le lundi : +1 sur 2.
    expect(summary.clients.total).toBe(3)
    expect(summary.clients.deltaRate).toBeCloseTo(1 / 2, 6)
  })
})

describe("période (filtre sur la date de début)", () => {
  test("`from` et `to` sont des jours entiers : de minuit au lendemain minuit, exclu", async () => {
    await DashboardServicesImpl.kpis(
      { from: "2026-11-01", to: "2026-11-30" },
      NOW
    )

    expect(read.findContracts).toHaveBeenCalledWith(expect.anything(), {
      from: d(11, 1),
      to: d(12, 1),
    })
  })

  test("une seule borne : l'autre ne limite pas", async () => {
    await DashboardServicesImpl.kpis({ from: "2026-11-01" }, NOW)
    expect(read.findContracts).toHaveBeenLastCalledWith(expect.anything(), {
      from: d(11, 1),
      to: null,
    })

    await DashboardServicesImpl.kpis({ to: "2026-10-31" }, NOW)
    expect(read.findContracts).toHaveBeenLastCalledWith(expect.anything(), {
      from: null,
      to: d(11, 1),
    })
  })

  test("une borne vide (`?from=`) vaut « pas de borne »", async () => {
    await DashboardServicesImpl.kpis({ from: "", to: "" }, NOW)

    expect(read.findContracts).toHaveBeenCalledWith(
      expect.anything(),
      NO_PERIOD
    )
  })

  test("le dernier jour compris : fin d'année, le lendemain est le 1er janvier", async () => {
    await DashboardServicesImpl.kpis({ to: "2026-12-31" }, NOW)

    expect(read.findContracts).toHaveBeenCalledWith(expect.anything(), {
      from: null,
      to: new Date(2027, 0, 1),
    })
  })

  test.each([
    ["un texte", { from: "demain" }],
    ["un jour qui n'existe pas", { to: "2026-02-31" }],
    ["une heure au lieu d'un jour", { from: "2026-11-01T10:00:00Z" }],
    [
      "une date de début après la date de fin",
      { from: "2026-11-30", to: "2026-11-01" },
    ],
  ])("%s : ValidationError, rien n'est lu", async (_label, query) => {
    await expect(DashboardServicesImpl.kpis(query, NOW)).rejects.toBeInstanceOf(
      ValidationError
    )

    expect(read.findContracts).not.toHaveBeenCalled()
  })

  test("un même jour pour `from` et `to` est une période valide", async () => {
    await DashboardServicesImpl.kpis(
      { from: "2026-11-04", to: "2026-11-04" },
      NOW
    )

    expect(read.findContracts).toHaveBeenCalledWith(expect.anything(), {
      from: d(11, 4),
      to: d(11, 5),
    })
  })

  test("la session est exigée avant de valider la période", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

    await expect(
      DashboardServicesImpl.kpis({ from: "demain" }, NOW)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})
