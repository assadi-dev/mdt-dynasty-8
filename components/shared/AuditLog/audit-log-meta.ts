import {
  Building2Icon,
  BuildingIcon,
  HandCoinsIcon,
  HistoryIcon,
  KeyRoundIcon,
  ShieldCheckIcon,
  UsersIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react"

// Le vocabulaire visuel du journal d'audit, partagé par « Mes activités » et la page admin : le libellé, l'icône et le ton de chaque
// catégorie. Les clés sont celles du catalogue (`AUDIT_CATEGORIES`) ; ce fichier ne les importe pas (un composant partagé n'importe
// rien de `features/`), une catégorie inconnue prend une icône neutre.
type CategoryMeta = {
  label: string
  icon: LucideIcon
  // Une action métier a une pastille or, une action de compte, d'équipe ou d'agence une pastille neutre.
  business: boolean
}

export const AUDIT_CATEGORY_META: Record<string, CategoryMeta> = {
  sale: { label: "Ventes", icon: HandCoinsIcon, business: true },
  rental: { label: "Locations", icon: KeyRoundIcon, business: true },
  property: { label: "Biens", icon: Building2Icon, business: true },
  client: { label: "Clients", icon: UsersIcon, business: true },
  account: { label: "Compte", icon: ShieldCheckIcon, business: false },
  team: { label: "Équipe", icon: UsersRoundIcon, business: false },
  agency: { label: "Agence", icon: BuildingIcon, business: false },
}

const UNKNOWN_CATEGORY: CategoryMeta = {
  label: "Autre",
  icon: HistoryIcon,
  business: false,
}

export const categoryMetaOf = (category: string): CategoryMeta =>
  AUDIT_CATEGORY_META[category] ?? UNKNOWN_CATEGORY

// Une suppression se montre en rouge (« Supprimé »), une restauration en neutre : le ton se lit sur la clé de l'action.
export const isDeletion = (action: string) => action.endsWith(".deleted")
export const isRestoration = (action: string) => action.endsWith(".restored")
