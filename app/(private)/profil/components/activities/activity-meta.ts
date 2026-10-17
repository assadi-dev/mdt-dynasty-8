import {
  Building2Icon,
  HandCoinsIcon,
  KeyRoundIcon,
  ShieldCheckIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import type {
  ActivityFilter,
  ActivityPeriod,
  ActivitySummary,
  ActivityType,
} from "@/features/audit/dto/schema"

type TypeMeta = {
  label: string
  icon: LucideIcon
  // Une action métier a une pastille or, une action de compte une pastille neutre.
  business: boolean
}

export const ACTIVITY_TYPE_META: Record<ActivityType, TypeMeta> = {
  sale: { label: "Ventes", icon: HandCoinsIcon, business: true },
  rental: { label: "Locations", icon: KeyRoundIcon, business: true },
  property: { label: "Biens", icon: Building2Icon, business: true },
  client: { label: "Clients", icon: UsersIcon, business: true },
  account: { label: "Compte", icon: ShieldCheckIcon, business: false },
}

// Puces de filtre, dans l'ordre de la maquette : Tout, Ventes, Locations, Biens, Clients, Compte.
export const ACTIVITY_FILTER_OPTIONS: {
  value: ActivityFilter
  label: string
}[] = [
  { value: "all", label: "Tout" },
  ...(Object.entries(ACTIVITY_TYPE_META) as [ActivityType, TypeMeta][]).map(
    ([value, meta]) => ({ value, label: meta.label })
  ),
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
