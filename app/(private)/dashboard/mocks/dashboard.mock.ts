import { wait } from "@/lib/delay"

import type {
  DashboardKpis,
  DashboardKpisDto,
  DashboardSummary,
} from "@/features/dashboard/dto/schema"

// Données fictives. La page appelle l'API réelle (`/api/v1/dashboard/kpis`, `features/dashboard`) ;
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
    })
  },
}
