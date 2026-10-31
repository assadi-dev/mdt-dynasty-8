import { wait } from "@/lib/delay"

import type { DashboardSummary, RevenueByZone } from "../types/dashboard"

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

// Chiffre d'affaires de Los Santos et de Blaine County, par mois (septembre : celui de la maquette).
const ZONE_AMOUNTS: Record<number, [ls: number, blaine: number]> = {
  1: [612_400, 98_300],
  2: [588_900, 121_700],
  3: [701_250, 140_600],
  4: [655_000, 162_400],
  5: [742_800, 131_900],
  6: [810_300, 175_200],
  7: [865_700, 190_450],
  8: [798_100, 168_900],
  9: [911_458, 213_799],
  10: [884_200, 204_100],
  11: [402_650, 87_300],
  12: [0, 0],
}

export const DashboardMock = {
  async summary(): Promise<DashboardSummary> {
    await wait(LATENCY_MS)
    return structuredClone(SUMMARY)
  },

  async revenueByZone(month: number): Promise<RevenueByZone> {
    await wait(LATENCY_MS)
    const [ls, blaine] = ZONE_AMOUNTS[month] ?? [0, 0]
    return {
      month,
      zones: [
        { key: "los-santos", label: "Location LS", amount: ls },
        {
          key: "blaine-county",
          label: "Location Blaine County",
          amount: blaine,
        },
      ],
    }
  },
}
