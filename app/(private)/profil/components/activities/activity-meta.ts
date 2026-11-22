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
  type ActivitySummary,
  type ActivityType,
} from "@/features/audit/dto/schema"

// Les catégories du filtre (choix multiple), dans l'ordre de la maquette : Ventes, Locations, Biens, Clients, Compte. Le libellé d'une
// catégorie est celui du journal (`AUDIT_CATEGORY_META`), partagé avec la page admin ; le profil n'en propose qu'un sous-ensemble.
export const ACTIVITY_TYPE_OPTIONS: { value: ActivityType; label: string }[] =
  ACTIVITY_TYPES.map((value) => ({
    value,
    label: categoryMetaOf(value).label,
  }))

export const KPI_META: Record<
  ActivitySummary["kpis"][number]["key"],
  { label: string; icon: LucideIcon }
> = {
  sales: { label: "Ventes conclues", icon: HandCoinsIcon },
  rentals: { label: "Locations signées", icon: KeyRoundIcon },
  properties: { label: "Biens ajoutés", icon: Building2Icon },
  clients: { label: "Clients suivis", icon: UsersIcon },
}
