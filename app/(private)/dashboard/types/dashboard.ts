// Les types viennent du schéma de la feature (`features/dashboard/dto/schema.ts`) : la page valide la réponse de
// l'API avec lui, une seule source de vérité. Montants en dollars, entiers ; pourcentages en fractions
// (0.0144 = 1,44 %).
export type {
  DashboardKpis,
  DashboardSummary,
  LatestTransaction,
  RevenueByTransactionType,
  RevenueByZone,
  TopContributor,
  TransactionTypeRevenue,
  WeekdayActivity,
  ZoneRevenue,
} from "@/features/dashboard/dto/schema"
