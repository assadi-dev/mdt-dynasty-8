import type {
  DashboardKpisDto,
  DashboardRevenueByZoneDto,
} from "@/features/dashboard/dto/schema"

const ROOT = ["dashboard"] as const

// Une seule requête alimente toutes les cartes (`GET /api/v1/dashboard/kpis`) : la clé porte la période
// demandée (objet, comparé en profondeur), aucune par défaut.
export const DASHBOARD_STATS = {
  kpis: (query: DashboardKpisDto = {}) => [...ROOT, "kpis", query] as const,
  // Le chiffre d'affaires par secteur : sa propre route (il n'est pas dans `kpis`), avec la même période.
  revenueByZone: (query: DashboardRevenueByZoneDto = {}) =>
    [...ROOT, "revenue-by-zone", query] as const,
} as const
