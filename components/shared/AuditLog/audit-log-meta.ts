import {
  Building2Icon,
  BuildingIcon,
  EyeOffIcon,
  HandCoinsIcon,
  HistoryIcon,
  KeyRoundIcon,
  LockKeyholeIcon,
  SettingsIcon,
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
  // Une action métier a une pastille or, une action de compte, d'équipe, de sécurité, de paramètres, d'agence ou privée une pastille neutre.
  business: boolean
}

export const AUDIT_CATEGORY_META: Record<string, CategoryMeta> = {
  sale: { label: "Ventes", icon: HandCoinsIcon, business: true },
  rental: { label: "Locations", icon: KeyRoundIcon, business: true },
  property: { label: "Biens", icon: Building2Icon, business: true },
  client: { label: "Clients", icon: UsersIcon, business: true },
  account: { label: "Compte", icon: ShieldCheckIcon, business: false },
  team: { label: "Équipe", icon: UsersRoundIcon, business: false },
  security: { label: "Sécurité", icon: LockKeyholeIcon, business: false },
  settings: { label: "Paramètres", icon: SettingsIcon, business: false },
  agency: { label: "Agence", icon: BuildingIcon, business: false },
  // Les favoris personnels des employés : lus du seul rôle système.
  private: { label: "Privé", icon: EyeOffIcon, business: false },
}

const UNKNOWN_CATEGORY: CategoryMeta = {
  label: "Autre",
  icon: HistoryIcon,
  business: false,
}

export const categoryMetaOf = (category: string): CategoryMeta =>
  AUDIT_CATEGORY_META[category] ?? UNKNOWN_CATEGORY

// Le type d'une action, lu sur le suffixe de sa clé (`client.created`, `property.deleted`) : création, modification, suppression, restauration ;
// tout le reste (connexion, mot de passe, déconnexion…) est un événement. Les mêmes formes que `AUDIT_KINDS` du catalogue, sans l'importer
// (un composant partagé n'importe rien de `features/`).
export const AUDIT_ACTION_TYPES = [
  "created",
  "updated",
  "deleted",
  "restored",
  "event",
] as const
export type AuditActionType = (typeof AUDIT_ACTION_TYPES)[number]

export function actionTypeOf(action: string): AuditActionType {
  if (action.endsWith(".created")) return "created"
  if (action.endsWith(".updated")) return "updated"
  if (action.endsWith(".deleted")) return "deleted"
  if (action.endsWith(".restored")) return "restored"
  return "event"
}

// Une suppression se montre en rouge (« Supprimé »), une restauration en neutre : le ton se lit sur la clé de l'action.
export const isDeletion = (action: string) => action.endsWith(".deleted")
export const isRestoration = (action: string) => action.endsWith(".restored")
