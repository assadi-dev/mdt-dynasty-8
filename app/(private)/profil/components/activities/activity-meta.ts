import {
  Building2Icon,
  HandCoinsIcon,
  KeyRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import { categoryMetaOf } from "@/components/shared/AuditLog/audit-log-meta"
import {
  ACTIVITY_TYPES,
  type ActivityFilter,
  type ActivityPeriod,
  type ActivitySummary,
} from "@/features/audit/dto/schema"

// Puces de filtre, dans l'ordre de la maquette : Tout, Ventes, Locations, Biens, Clients, Compte. Le libellé et l'icône d'une catégorie
// sont ceux du journal (`AUDIT_CATEGORY_META`), partagés avec la page admin ; le profil n'en montre qu'un sous-ensemble.
export const ACTIVITY_FILTER_OPTIONS: {
  value: ActivityFilter
  label: string
}[] = [
  { value: "all", label: "Tout" },
  ...ACTIVITY_TYPES.map((value) => ({
    value,
    label: categoryMetaOf(value).label,
  })),
]

export const ACTIVITY_PERIOD_OPTIONS: {
  value: ActivityPeriod
  label: string
}[] = [
  { value: "7d", label: "7 derniers jours" },
  { value: "30d", label: "30 derniers jours" },
  { value: "90d", label: "90 derniers jours" },
]

export const KPI_META: Record<
  ActivitySummary["kpis"][number]["key"],
  { label: string; icon: LucideIcon }
> = {
  sales: { label: "Ventes conclues", icon: HandCoinsIcon },
  rentals: { label: "Locations signées", icon: KeyRoundIcon },
  properties: { label: "Biens ajoutés", icon: Building2Icon },
  clients: { label: "Clients suivis", icon: UsersIcon },
}
