// Les types viennent du schéma de la feature (`features/dashboard/dto/schema.ts`) : la page valide la réponse de
// l'API avec lui, une seule source de vérité. Montants en dollars, entiers ; pourcentages en fractions
// (0.0144 = 1,44 %).
export type {
  DashboardKpis,
  DashboardSummary,
  LatestTransaction,
  RevenueByTransactionType,
  TopContributor,
  TransactionTypeRevenue,
  WeekdayActivity,
} from "@/features/dashboard/dto/schema"

// Le chiffre d'affaires par secteur n'a pas encore de route : ses types sont ceux de la page, tant que la
// réponse n'est pas décrite par un schéma de `features/dashboard/dto/schema.ts` (où ils iront avec la route).
// Le chiffre d'affaires d'un secteur (une zone) sur les contrats de la période, en dollars entiers.
export type ZoneRevenue = {
  zoneId: string
  name: string
  amount: number
}

// Tous les secteurs, y compris ceux qui n'ont rien rapporté : le filtre de la carte en tire ses choix.
export type RevenueByZone = {
  zones: ZoneRevenue[]
}
