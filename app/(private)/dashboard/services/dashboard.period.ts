import type { Period } from "@/lib/period"

// La période du tableau de bord est celle du sélecteur partagé (`lib/period.ts`) : un lien partagé et les tests gardent leurs imports.
export * from "@/lib/period"
export type DashboardPeriod = Period
