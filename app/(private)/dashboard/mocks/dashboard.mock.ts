import { wait } from "@/lib/delay"

import type {
  DashboardKpis,
  DashboardKpisDto,
  DashboardRevenueByZoneDto,
  DashboardSummary,
  LatestTransaction,
  RevenueByZone,
  TopContributor,
  WeekdayActivity,
} from "@/features/dashboard/dto/schema"

// Données fictives. La page appelle l'API réelle (`/api/v1/dashboard/kpis` et `/revenue-by-zone`, `features/dashboard`) ;
// `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et les tests) la remplace par ce mock. Il n'est importé que par
// `services/dashboard.api.ts` ; sa fonction est async et de la forme de la route.
export const USE_DASHBOARD_MOCK =
  process.env.NEXT_PUBLIC_USE_DASHBOARD_MOCK === "true"

const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const SUMMARY: DashboardSummary = {
  revenue: {
    total: 1_125_257,
    deltaRate: 0.0144,
    deltaAmount: 16_191,
    since: "2026-09-14",
  },
  rentals: 1577,
  sales: 12,
  clients: { total: 667, deltaRate: 0.0435 },
}

// Les types seedés (`features/transaction-types/services.ts`), dans l'ordre de la V1.
const TRANSACTION_TYPES = [
  {
    transactionTypeId: "location-ls",
    name: "Location LS",
    commercialMode: "rental",
  },
  { transactionTypeId: "ventes-ls", name: "Ventes LS", commercialMode: "sale" },
  {
    transactionTypeId: "location-lv",
    name: "Location Las Venturas",
    commercialMode: "rental",
  },
  {
    transactionTypeId: "ventes-lv",
    name: "Ventes Las Venturas",
    commercialMode: "sale",
  },
  {
    transactionTypeId: "location-bc",
    name: "Location Blaine County",
    commercialMode: "rental",
  },
  {
    transactionTypeId: "ventes-bc",
    name: "Ventes Blaine County",
    commercialMode: "sale",
  },
] as const

// Chiffre d'affaires de chaque type (même ordre) sur l'ensemble des contrats.
const AMOUNTS = [402_650, 180_000, 31_200, 0, 87_300, 45_000]

// Le chiffre d'affaires de chaque secteur, par ordre alphabétique. Noms et montants fictifs (les secteurs réels sont
// ceux de l'onglet « Secteurs », « Nord » et « Sud » au seed) ; la somme est celle des types ci-dessus. Un secteur à
// 0 reste dans la liste, comme un type qui n'a rien rapporté.
const ZONES: RevenueByZone["zones"] = [
  { zoneId: "zone-blaine-county", name: "Blaine County", amount: 100_400 },
  { zoneId: "zone-las-venturas", name: "Las Venturas", amount: 0 },
  { zoneId: "zone-nord", name: "Nord", amount: 398_400 },
  { zoneId: "zone-sud", name: "Sud", amount: 247_350 },
]

// Contrats commencés chaque jour, du lundi au dimanche : la somme est celle des locations et ventes du résumé.
const WEEKDAY_TOTALS = [220, 215, 330, 260, 310, 110, 144]
const WEEKDAY_SALES = [1, 0, 3, 2, 4, 0, 2]

// Ce qu'une location (loyers cumulés) et une vente rapportent en moyenne : le revenu des jours est de l'ordre du
// revenu total du résumé.
const RENTAL_AVERAGE = 580
const SALE_AVERAGE = 17_500

const ACTIVITY_BY_WEEKDAY: WeekdayActivity[] = WEEKDAY_TOTALS.map(
  (total, weekday) => ({
    weekday,
    rentals: total - WEEKDAY_SALES[weekday],
    sales: WEEKDAY_SALES[weekday],
    rentalsAmount: (total - WEEKDAY_SALES[weekday]) * RENTAL_AVERAGE,
    salesAmount: WEEKDAY_SALES[weekday] * SALE_AVERAGE,
  })
)

// Le classement de la maquette (« Top contributions des employés »), complété jusqu'à dix vendeurs.
const TOP_CONTRIBUTORS: TopContributor[] = [
  ["Romy", "Lyons", 15, 12_425],
  ["Gadalero", "Makua", 63, 6_360],
  ["Eli", "Zachariassen", 19, 3_303],
  ["Harley", "Parker", 43, 3_275],
  ["Carmelo", "De Obaldia", 27, 2_054],
  ["Cassidy", "Prince", 16, 1_652],
  ["Nova", "Whitaker", 12, 1_320],
  ["Dante", "Morales", 9, 980],
  ["Iris", "Delacroix", 7, 640],
  ["Rex", "Calloway", 4, 410],
].map(([firstName, lastName, rentals, amount], index) => ({
  employeeId: `employee-${index + 1}`,
  firstName: firstName as string,
  lastName: lastName as string,
  rentals: rentals as number,
  sales: 0,
  amount: amount as number,
}))

// Les dix dernières opérations, les trois premières étant celles de la maquette ; dates à l'heure locale pour que
// l'affichage soit stable.
const LATEST_TRANSACTIONS: LatestTransaction[] = [
  ["Motel", 20, "rental", new Date(2026, 8, 19, 1, 42)],
  ["Motel", 20, "rental", new Date(2026, 8, 19, 1, 40)],
  ["Shell 4 pièces", 150, "rental", new Date(2026, 8, 19, 1, 40)],
  ["Appart Lesters", 45, "rental", new Date(2026, 8, 18, 22, 15)],
  ["Villa Vinewood", 12_000, "sale", new Date(2026, 8, 18, 19, 3)],
  ["Eli House", 80, "rental", new Date(2026, 8, 18, 16, 30)],
  ["Entrepôt Elysian", 35, "rental", new Date(2026, 8, 18, 11, 12)],
  ["Top1Appart", 32, "rental", new Date(2026, 8, 17, 21, 48)],
  ["Loft Rockford", 8_500, "sale", new Date(2026, 8, 17, 14, 5)],
  ["Motel", 20, "rental", new Date(2026, 8, 17, 9, 27)],
].map(([propertyName, total, commercialMode, startedAt], index) => ({
  transactionId: `transaction-${index + 1}`,
  propertyName: propertyName as string,
  propertyTypeName: propertyName === "Villa Vinewood" ? "Villa" : "Appartement",
  transactionTypeName: commercialMode === "sale" ? "Ventes LS" : "Location LS",
  commercialMode: commercialMode as "rental" | "sale",
  total: total as number,
  startedAt: startedAt as Date,
}))

export const DashboardMock = {
  // La période (`from`, `to`) est ignorée : les chiffres fictifs ne dépendent pas des dates.
  async kpis(_query?: DashboardKpisDto): Promise<DashboardKpis> {
    await wait(LATENCY_MS)
    return structuredClone({
      summary: SUMMARY,
      revenueByTransactionType: {
        types: TRANSACTION_TYPES.map((type, index) => ({
          ...type,
          amount: AMOUNTS[index] ?? 0,
        })),
      },
      activityByWeekday: ACTIVITY_BY_WEEKDAY,
      topContributors: TOP_CONTRIBUTORS,
      latestTransactions: LATEST_TRANSACTIONS,
    })
  },

  // Le chiffre d'affaires par secteur (`/api/v1/dashboard/revenue-by-zone`) : la période et `zoneIds` sont ignorés,
  // les quatre secteurs fictifs sont toujours rendus.
  async revenueByZone(
    _query?: DashboardRevenueByZoneDto
  ): Promise<RevenueByZone> {
    await wait(LATENCY_MS)
    return structuredClone({ zones: ZONES })
  },
}
