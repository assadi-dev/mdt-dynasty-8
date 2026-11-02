import type { DashboardKpisDto } from "@/features/dashboard/dto/schema"

const ROOT = ["dashboard"] as const

// Une seule requête alimente toutes les cartes (`GET /api/v1/dashboard/kpis`) : la clé porte la période
// demandée (objet, comparé en profondeur), aucune par défaut.
export const DASHBOARD_STATS = {
  kpis: (query: DashboardKpisDto = {}) => [...ROOT, "kpis", query] as const,
} as const
