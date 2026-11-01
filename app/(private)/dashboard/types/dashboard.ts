import type { TransactionCommercialMode } from "@/features/transaction-types/dto/schema"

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

// Le chiffre d'affaires d'un type de transaction (« Location LS », « Ventes Blaine County »…) sur le mois.
export type TransactionTypeRevenue = {
  transactionTypeId: string
  name: string
  commercialMode: TransactionCommercialMode
  amount: number
}

export type RevenueByTransactionType = {
  // Le mois en cours, 1 à 12.
  month: number
  // Tous les types, dans leur ordre d'affichage, y compris ceux qui n'ont rien rapporté.
  types: TransactionTypeRevenue[]
}
