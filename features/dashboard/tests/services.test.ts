// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import type {
  ContractRow,
  TransactionTypeRow,
  ZoneContractRow,
  ZoneRow,
} from "../entities/repository"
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
    findZoneContracts: vi.fn(),
    findZones: vi.fn(),
    findTransactionTypes: vi.fn(),
    findSellers: vi.fn(),
    findProperties: vi.fn(),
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

let sequence = 0

function contract(overrides: Partial<ContractRow> = {}): ContractRow {
  sequence += 1
  return {
    transactionId: `transaction-${sequence}`,
    transactionTypeId: "type-ls",
    commercialMode: "rental",
    total: 100,
    startedAt: d(10, 26, 9),
    endedAt: null,
    clientId: "client-1",
    sellerId: "employee-1",
    propertyId: "property-1",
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
  read.findZoneContracts.mockResolvedValue([])
  read.findZones.mockResolvedValue([])
  read.findTransactionTypes.mockResolvedValue(TYPES)
  read.findSellers.mockResolvedValue([])
  read.findProperties.mockResolvedValue([])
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

describe("activité par jour de la semaine", () => {
  test("toujours sept jours, du lundi (0) au dimanche (6), même sans contrat", async () => {
    const { activityByWeekday } = await DashboardServicesImpl.kpis({}, NOW)

    expect(activityByWeekday).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        rentals: 0,
        sales: 0,
        rentalsAmount: 0,
        salesAmount: 0,
      }))
    )
  })

  test("chaque contrat compte le jour où il a commencé, locations et ventes à part", async () => {
    read.findContracts.mockResolvedValue([
      // Lundi 26 octobre ×2 (une location, une vente), mercredi 28, dimanche 1er novembre.
      contract({ startedAt: d(10, 26, 9) }),
      contract({ startedAt: d(10, 26, 18), commercialMode: "sale" }),
      contract({ startedAt: d(10, 28, 12) }),
      contract({ startedAt: d(11, 1, 23, 30) }),
      // Un autre lundi.
      contract({ startedAt: d(11, 2, 8) }),
    ])

    const { activityByWeekday } = await DashboardServicesImpl.kpis({}, NOW)

    // Mercredi 4 novembre, 10 h : la location du lundi 26 a couru 9 jours entiers (10 loyers dus), celle du
    // lundi 2 deux jours (3 loyers), celle du mercredi 28 six jours (7), celle du dimanche deux jours (3) ; la
    // vente rapporte une fois son prix.
    expect(activityByWeekday[0]).toEqual({
      weekday: 0,
      rentals: 2,
      sales: 1,
      rentalsAmount: 1300,
      salesAmount: 100,
    })
    expect(activityByWeekday[2]).toEqual({
      weekday: 2,
      rentals: 1,
      sales: 0,
      rentalsAmount: 700,
      salesAmount: 0,
    })
    expect(activityByWeekday[6]).toEqual({
      weekday: 6,
      rentals: 1,
      sales: 0,
      rentalsAmount: 300,
      salesAmount: 0,
    })
    expect(activityByWeekday[1]).toEqual({
      weekday: 1,
      rentals: 0,
      sales: 0,
      rentalsAmount: 0,
      salesAmount: 0,
    })
  })

  test("la somme des jours est le nombre de contrats retenus", async () => {
    read.findContracts.mockResolvedValue([
      contract({ startedAt: d(10, 20) }),
      contract({ startedAt: d(10, 22), commercialMode: "sale" }),
      contract({ startedAt: d(10, 29) }),
    ])

    const { activityByWeekday, summary } = await DashboardServicesImpl.kpis(
      {},
      NOW
    )

    expect(
      activityByWeekday.reduce((sum, day) => sum + day.rentals + day.sales, 0)
    ).toBe(summary.rentals + summary.sales)
    // Et la somme de ce qu'ils ont rapporté est le revenu total.
    expect(
      activityByWeekday.reduce(
        (sum, day) => sum + day.rentalsAmount + day.salesAmount,
        0
      )
    ).toBe(summary.revenue.total)
  })
})

describe("top contributions", () => {
  const SELLERS = [
    { id: "ana", firstName: "Ana", lastName: "Lopez" },
    { id: "ben", firstName: "Ben", lastName: "Carter" },
    { id: "cal", firstName: "Cal", lastName: "Reed" },
  ]

  // Vendues le 3 novembre, à 10 h : un jour dû (le premier) à 100 $ = 100 $ chacune, locations en cours
  // (le 4 à 10 h, un jour entier de plus : 200 $).
  const sale = (sellerId: string, total: number) =>
    contract({
      sellerId,
      total,
      commercialMode: "sale",
      startedAt: d(11, 3, 10),
    })

  test("classe les vendeurs par revenu, du plus gros au plus petit, avec leur nom et leurs contrats", async () => {
    read.findContracts.mockResolvedValue([
      sale("ana", 500),
      contract({ sellerId: "ben", total: 100, startedAt: d(11, 3, 10) }),
      contract({ sellerId: "ben", total: 100, startedAt: d(11, 3, 10) }),
      sale("cal", 900),
    ])
    read.findSellers.mockResolvedValue(SELLERS)

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(topContributors).toEqual([
      {
        employeeId: "cal",
        firstName: "Cal",
        lastName: "Reed",
        rentals: 0,
        sales: 1,
        amount: 900,
      },
      {
        employeeId: "ana",
        firstName: "Ana",
        lastName: "Lopez",
        rentals: 0,
        sales: 1,
        amount: 500,
      },
      // Deux locations commencées le 3 à 10 h : deux jours dus chacune à 100 $ (le 3 et le 4).
      {
        employeeId: "ben",
        firstName: "Ben",
        lastName: "Carter",
        rentals: 2,
        sales: 0,
        amount: 400,
      },
    ])
  })

  test("le total d'un vendeur suit le revenu des contrats retenus : une location arrêtée ne rapporte que jusqu'à sa fin", async () => {
    read.findContracts.mockResolvedValue([
      contract({
        sellerId: "ana",
        total: 100,
        startedAt: d(11, 1, 10),
        endedAt: d(11, 2, 10),
      }),
    ])
    read.findSellers.mockResolvedValue(SELLERS)

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    // Le 1er et le 2 (un jour entier écoulé à la fin) : 2 × 100 $.
    expect(topContributors[0].amount).toBe(200)
  })

  test("à revenu égal, le plus de contrats d'abord, puis l'identifiant", async () => {
    read.findContracts.mockResolvedValue([
      sale("cal", 100),
      sale("ben", 100),
      sale("ana", 50),
      sale("ana", 50),
    ])
    read.findSellers.mockResolvedValue(SELLERS)

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(topContributors.map((seller) => seller.employeeId)).toEqual([
      "ana",
      "ben",
      "cal",
    ])
  })

  test("dix vendeurs au plus, et seuls leurs noms sont lus", async () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"]
    read.findContracts.mockResolvedValue(
      ids.map((id, index) => sale(id, 1000 - index))
    )
    read.findSellers.mockImplementation(async (wanted) =>
      wanted.map((id) => ({ id, firstName: id, lastName: "X" }))
    )

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(topContributors.map((seller) => seller.employeeId)).toEqual(
      ids.slice(0, 10)
    )
    expect(read.findSellers).toHaveBeenCalledWith(ids.slice(0, 10))
  })

  test("un vendeur dont la fiche manque est écarté plutôt que de casser la page", async () => {
    read.findContracts.mockResolvedValue([sale("ana", 500), sale("ghost", 900)])
    read.findSellers.mockResolvedValue(SELLERS)

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(topContributors.map((seller) => seller.employeeId)).toEqual(["ana"])
  })

  test("sans contrat : classement vide, aucune fiche lue", async () => {
    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(topContributors).toEqual([])
    expect(read.findSellers).toHaveBeenCalledWith([])
  })

  test("sans « stats équipe », le classement ne porte que sur ses propres contrats", async () => {
    read.findContracts.mockResolvedValue([sale("employee-1", 700)])
    read.findSellers.mockResolvedValue([
      { id: "employee-1", firstName: "Dominic", lastName: "Weston" },
    ])

    const { topContributors } = await DashboardServicesImpl.kpis({}, NOW)

    expect(read.findContracts).toHaveBeenCalledWith(
      { kind: "own", sellerId: "employee-1" },
      NO_PERIOD
    )
    expect(topContributors).toHaveLength(1)
    expect(topContributors[0]).toMatchObject({
      employeeId: "employee-1",
      amount: 700,
    })
  })
})

describe("dernières opérations", () => {
  const PROPERTIES = [
    { id: "motel", name: "Motel", typeName: "Appartement" },
    { id: "shell", name: "Shell 4 pièces", typeName: "Appartement" },
    { id: "villa", name: "Villa", typeName: "Prestige" },
    { id: "loft", name: "Loft", typeName: "Appartement" },
  ]

  test("les plus récentes d'abord, avec le bien, le type de transaction et le total", async () => {
    read.findContracts.mockResolvedValue([
      contract({
        transactionId: "old",
        propertyId: "loft",
        startedAt: d(10, 1, 9),
      }),
      contract({
        transactionId: "t-2",
        propertyId: "motel",
        total: 20,
        startedAt: d(11, 3, 1, 40),
      }),
      contract({
        transactionId: "t-1",
        propertyId: "shell",
        total: 150,
        startedAt: d(11, 3, 1, 42),
      }),
      contract({
        transactionId: "t-3",
        propertyId: "villa",
        total: 9000,
        commercialMode: "sale",
        transactionTypeId: "type-sale",
        startedAt: d(11, 2, 18),
      }),
    ])
    read.findProperties.mockResolvedValue(PROPERTIES)

    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions.slice(0, 3)).toEqual([
      {
        transactionId: "t-1",
        propertyName: "Shell 4 pièces",
        propertyTypeName: "Appartement",
        transactionTypeName: "Location LS",
        commercialMode: "rental",
        total: 150,
        startedAt: d(11, 3, 1, 42),
      },
      {
        transactionId: "t-2",
        propertyName: "Motel",
        propertyTypeName: "Appartement",
        transactionTypeName: "Location LS",
        commercialMode: "rental",
        total: 20,
        startedAt: d(11, 3, 1, 40),
      },
      {
        transactionId: "t-3",
        propertyName: "Villa",
        propertyTypeName: "Prestige",
        transactionTypeName: "Ventes LS",
        commercialMode: "sale",
        total: 9000,
        startedAt: d(11, 2, 18),
      },
    ])
    expect(latestTransactions.map((item) => item.transactionId)).toEqual([
      "t-1",
      "t-2",
      "t-3",
      "old",
    ])
  })

  test("dix opérations au plus, et seuls les biens de celles-là sont lus", async () => {
    // La 1ʳᵉ commence le 1er octobre, la 12ᵉ le 12 : les deux plus anciennes sont écartées.
    read.findContracts.mockResolvedValue(
      Array.from({ length: 12 }, (_, index) =>
        contract({
          transactionId: `t-${index + 1}`,
          propertyId: `property-${index + 1}`,
          startedAt: d(10, index + 1, 9),
        })
      )
    )
    read.findProperties.mockImplementation(async (wanted) =>
      wanted.map((id) => ({ id, name: id, typeName: "Appartement" }))
    )

    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions.map((item) => item.transactionId)).toEqual(
      Array.from({ length: 10 }, (_, index) => `t-${12 - index}`)
    )
    expect(read.findProperties).toHaveBeenCalledWith(
      Array.from({ length: 10 }, (_, index) => `property-${12 - index}`)
    )
  })

  test("à instant égal, l'identifiant le plus grand d'abord (ordre stable)", async () => {
    read.findContracts.mockResolvedValue([
      contract({ transactionId: "a", propertyId: "motel" }),
      contract({ transactionId: "b", propertyId: "shell" }),
    ])
    read.findProperties.mockResolvedValue(PROPERTIES)

    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions.map((item) => item.transactionId)).toEqual([
      "b",
      "a",
    ])
  })

  test("le nom d'un type supprimé reste lisible", async () => {
    read.findTransactionTypes.mockResolvedValue([
      ...TYPES,
      {
        id: "type-old",
        name: "Ancienne location",
        commercialMode: "rental",
        deletedAt: d(10, 1),
      },
    ])
    read.findContracts.mockResolvedValue([
      contract({ propertyId: "motel", transactionTypeId: "type-old" }),
    ])
    read.findProperties.mockResolvedValue(PROPERTIES)

    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions[0].transactionTypeName).toBe("Ancienne location")
  })

  test("une opération dont le bien est introuvable est écartée", async () => {
    read.findContracts.mockResolvedValue([contract({ propertyId: "ghost" })])

    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions).toEqual([])
  })

  test("sans contrat : aucune opération", async () => {
    const { latestTransactions } = await DashboardServicesImpl.kpis({}, NOW)

    expect(latestTransactions).toEqual([])
    expect(read.findProperties).toHaveBeenCalledWith([])
  })
})

describe("chiffre d'affaires par secteur", () => {
  const zoneContract = (
    overrides: Partial<ZoneContractRow> = {}
  ): ZoneContractRow => ({ ...contract(), zoneId: "zone-nord", ...overrides })

  const ZONES: ZoneRow[] = [
    { id: "zone-nord", name: "Nord", deletedAt: null },
    { id: "zone-sud", name: "Sud", deletedAt: null },
    { id: "zone-est", name: "Est", deletedAt: null },
  ]

  // Nord : une location en cours depuis le 26/10 à 9 h, 100 $/jour (payée 10 fois : 26/10 … 4/11 à 9 h) et une vente de
  // 50 000 $ le 3/11. Sud : une location de 30 $/jour du 30/10 à 9 h au 2/11 à 12 h (payée 4 fois). Est : rien.
  const CONTRACTS: ZoneContractRow[] = [
    zoneContract(),
    zoneContract({
      transactionTypeId: "type-sale",
      commercialMode: "sale",
      total: 50_000,
      startedAt: d(11, 3, 12),
    }),
    zoneContract({
      zoneId: "zone-sud",
      total: 30,
      startedAt: d(10, 30, 9),
      endedAt: d(11, 2, 12),
    }),
  ]

  beforeEach(() => {
    read.findZones.mockResolvedValue(ZONES)
    read.findZoneContracts.mockResolvedValue(CONTRACTS)
  })

  test("une entrée par secteur, dans l'ordre du repository, y compris ceux à 0", async () => {
    const { zones } = await DashboardServicesImpl.revenueByZone({}, NOW)

    expect(zones).toEqual([
      { zoneId: "zone-nord", name: "Nord", amount: 51_000 },
      { zoneId: "zone-sud", name: "Sud", amount: 120 },
      { zoneId: "zone-est", name: "Est", amount: 0 },
    ])
  })

  test("même calcul que le revenu total : les secteurs additionnés redonnent `summary.revenue.total`", async () => {
    // Les mêmes contrats, lus par les deux voies : tous ont un secteur, donc rien n'est écarté.
    read.findContracts.mockResolvedValue(
      CONTRACTS.map(({ zoneId: _zoneId, ...row }) => row)
    )

    const { zones } = await DashboardServicesImpl.revenueByZone({}, NOW)
    const { summary } = await DashboardServicesImpl.kpis({}, NOW)

    expect(zones.reduce((sum, zone) => sum + zone.amount, 0)).toBe(
      summary.revenue.total
    )
  })

  test("une location arrêtée ne rapporte que jusqu'à sa fin ; un contrat à venir ne compte pas encore", async () => {
    read.findZoneContracts.mockResolvedValue([
      zoneContract({ startedAt: d(10, 30, 9), endedAt: d(11, 2, 12) }),
      zoneContract({ startedAt: d(11, 5, 9) }),
    ])

    const { zones } = await DashboardServicesImpl.revenueByZone({}, NOW)

    // Paiements du 30/10, 31/10, 1/11 et 2/11 à 9 h ; ceux des 3 et 4/11 tombent après la fin.
    expect(zones[0].amount).toBe(400)
  })

  test("un secteur supprimé n'apparaît que s'il a rapporté quelque chose", async () => {
    read.findZones.mockResolvedValue([
      ...ZONES,
      { id: "zone-old", name: "Ancien", deletedAt: d(10, 1) },
      { id: "zone-old-paid", name: "Ancien payé", deletedAt: d(10, 1) },
    ])
    read.findZoneContracts.mockResolvedValue([
      zoneContract({
        zoneId: "zone-old-paid",
        total: 70,
        startedAt: d(11, 4, 9),
      }),
    ])

    const { zones } = await DashboardServicesImpl.revenueByZone({}, NOW)

    const ids = zones.map((zone) => zone.zoneId)
    expect(ids).toContain("zone-old-paid")
    expect(ids).not.toContain("zone-old")
  })

  test("sans contrat : tous les secteurs à 0 ; sans secteur : liste vide", async () => {
    read.findZoneContracts.mockResolvedValue([])
    expect(
      (await DashboardServicesImpl.revenueByZone({}, NOW)).zones.map(
        (zone) => zone.amount
      )
    ).toEqual([0, 0, 0])

    read.findZones.mockResolvedValue([])
    expect(await DashboardServicesImpl.revenueByZone({}, NOW)).toEqual({
      zones: [],
    })
  })

  describe("filtre par secteur", () => {
    test("sans `zoneIds`, les deux lectures portent sur tous les secteurs", async () => {
      await DashboardServicesImpl.revenueByZone({}, NOW)

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        { kind: "own", sellerId: "employee-1" },
        NO_PERIOD,
        undefined
      )
      expect(read.findZones).toHaveBeenCalledWith(undefined)
    })

    test("`zoneIds` est transmis aux deux lectures : les contrats et les secteurs rendus", async () => {
      await DashboardServicesImpl.revenueByZone(
        { zoneIds: ["zone-nord", "zone-sud"] },
        NOW
      )

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        expect.anything(),
        NO_PERIOD,
        ["zone-nord", "zone-sud"]
      )
      expect(read.findZones).toHaveBeenCalledWith(["zone-nord", "zone-sud"])
    })

    test("en texte (query string) : séparé par des virgules, espaces et doublons retirés", async () => {
      await DashboardServicesImpl.revenueByZone(
        { zoneIds: "zone-nord, zone-sud,zone-nord," },
        NOW
      )

      expect(read.findZones).toHaveBeenCalledWith(["zone-nord", "zone-sud"])
    })

    test("une liste vide est refusée (un filtre absent s'omet) : aucune lecture", async () => {
      await expect(
        DashboardServicesImpl.revenueByZone({ zoneIds: "" }, NOW)
      ).rejects.toBeInstanceOf(ValidationError)
      await expect(
        DashboardServicesImpl.revenueByZone({ zoneIds: [] }, NOW)
      ).rejects.toBeInstanceOf(ValidationError)

      expect(read.findZoneContracts).not.toHaveBeenCalled()
      expect(read.findZones).not.toHaveBeenCalled()
    })
  })

  describe("période (filtre sur la date de début)", () => {
    test("`from` et `to` sont des jours entiers : de minuit au lendemain minuit, exclu", async () => {
      await DashboardServicesImpl.revenueByZone(
        { from: "2026-11-01", to: "2026-11-30" },
        NOW
      )

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        expect.anything(),
        { from: d(11, 1), to: d(12, 1) },
        undefined
      )
    })

    test("une seule borne : l'autre ne limite pas", async () => {
      await DashboardServicesImpl.revenueByZone({ from: "2026-11-01" }, NOW)

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        expect.anything(),
        { from: d(11, 1), to: null },
        undefined
      )
    })

    test("un jour inexistant ou un début après la fin : refusé", async () => {
      await expect(
        DashboardServicesImpl.revenueByZone({ from: "2026-02-31" }, NOW)
      ).rejects.toBeInstanceOf(ValidationError)
      await expect(
        DashboardServicesImpl.revenueByZone(
          { from: "2026-11-30", to: "2026-11-01" },
          NOW
        )
      ).rejects.toBeInstanceOf(ValidationError)
      expect(read.findZoneContracts).not.toHaveBeenCalled()
    })
  })

  describe("accès et périmètre", () => {
    test("session seulement : aucune permission de ressource n'est exigée", async () => {
      await DashboardServicesImpl.revenueByZone({}, NOW)

      expect(accounts.requireUser).toHaveBeenCalledTimes(1)
      expect(accounts.requirePermission).not.toHaveBeenCalled()
    })

    test("sans session : refusé avant toute validation et toute lecture", async () => {
      accounts.requireUser.mockRejectedValue(new UnauthenticatedError())

      await expect(
        DashboardServicesImpl.revenueByZone({ from: "pas un jour" }, NOW)
      ).rejects.toBeInstanceOf(UnauthenticatedError)

      expect(read.findZoneContracts).not.toHaveBeenCalled()
      expect(read.findZones).not.toHaveBeenCalled()
    })

    test("sans « stats équipe », l'employé ne voit que ses propres ventes", async () => {
      await DashboardServicesImpl.revenueByZone({}, NOW)

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        { kind: "own", sellerId: "employee-1" },
        NO_PERIOD,
        undefined
      )
    })

    test("avec `dashboard:read-team-stats`, le périmètre est l'agence entière", async () => {
      accounts.requireUser.mockResolvedValue(
        userWith(["dashboard:read-team-stats"])
      )

      await DashboardServicesImpl.revenueByZone({}, NOW)

      expect(read.findZoneContracts).toHaveBeenCalledWith(
        { kind: "team" },
        NO_PERIOD,
        undefined
      )
    })
  })
})
