// Montants en dollars, entiers. Les pourcentages sont des fractions (0.0144 = 1,44 %).
export type DashboardSummary = {
  revenue: {
    total: number
    deltaRate: number
    deltaAmount: number
    // Début de la période de comparaison, en ISO (« 2026-09-14 »).
    since: string
  }
  // Locations et ventes conclues ce mois-ci.
  rentals: number
  sales: number
  clients: {
    total: number
    deltaRate: number
  }
}

export type RevenueZone = {
  key: string
  label: string
  amount: number
}

export type RevenueByZone = {
  // 1 à 12.
  month: number
  zones: RevenueZone[]
}
