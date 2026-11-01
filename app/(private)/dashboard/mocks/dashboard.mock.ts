import { wait } from "@/lib/delay"

import type {
  DashboardSummary,
  RevenueByTransactionType,
} from "../types/dashboard"

// Données fictives : il n'y a pas encore de feature `dashboard/` ni de route. Ce dossier n'est
// importé que par `services/dashboard.api.ts`. Les fonctions sont async, de la forme des futures
// routes : les brancher ne changera que `dashboard.api.ts`.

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

// Chiffre d'affaires de chaque type (même ordre), par mois.
const AMOUNTS: Record<number, number[]> = {
  1: [612_400, 250_000, 41_000, 0, 98_300, 0],
  2: [588_900, 0, 38_500, 120_000, 121_700, 0],
  3: [701_250, 310_000, 52_300, 0, 140_600, 85_000],
  4: [655_000, 0, 47_800, 0, 162_400, 0],
  5: [742_800, 425_000, 60_100, 0, 131_900, 0],
  6: [810_300, 0, 58_700, 0, 175_200, 92_000],
  7: [865_700, 280_000, 66_400, 140_000, 190_450, 0],
  8: [798_100, 0, 61_900, 0, 168_900, 0],
  9: [911_458, 0, 0, 0, 213_799, 0],
  10: [884_200, 360_000, 70_300, 0, 204_100, 0],
  11: [402_650, 180_000, 31_200, 0, 87_300, 45_000],
  12: [0, 0, 0, 0, 0, 0],
}

export const DashboardMock = {
  async summary(): Promise<DashboardSummary> {
    await wait(LATENCY_MS)
    return structuredClone(SUMMARY)
  },

  // Le mois en cours : la future route le déduira de la date du serveur.
  async revenueByTransactionType(): Promise<RevenueByTransactionType> {
    await wait(LATENCY_MS)
    const month = new Date().getMonth() + 1
    const amounts = AMOUNTS[month] ?? []
    return {
      month,
      types: TRANSACTION_TYPES.map((type, index) => ({
        ...type,
        amount: amounts[index] ?? 0,
      })),
    }
  },
}
