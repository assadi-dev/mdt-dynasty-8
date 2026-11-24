import type { Permission } from "@/features/roles/entities/permissions"

// Ce que l'utilisateur connecté peut faire sur les rôles, calculé côté serveur
// (`services/roles.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type RoleAbilities = {
  // Créer un rôle (et dupliquer) : `role:create`.
  canCreate: boolean
  // Modifier le nom et les actions d'un rôle : `role:update`. Quels rôles, c'est `RoleListItem.editable`.
  canUpdate: boolean
  // Supprimer un rôle sans membre : `role:delete`. Quels rôles, c'est `RoleListItem.editable`.
  canDelete: boolean
  // Le rang de l'utilisateur (0 = Admin) : un rôle ne se place que sous le sien.
  actorLevel: number
  // Les actions que l'utilisateur peut cocher ou décocher : celles de son propre rôle, jamais celles
  // réservées au système, et le contrôle total (`link:*`) d'une page dont il a toutes les actions. Les
  // autres s'affichent mais ne se changent pas.
  grantable: Permission[]
}

// Ce que l'éditeur change sur un rôle, avant de l'enregistrer.
export type RoleDraft = {
  // Absent : le nom ne change pas.
  name?: string
  // Absent : les actions ne changent pas. Sinon la liste COMPLÈTE.
  permissions?: Permission[]
}

// Une différence entre le rôle enregistré et son brouillon.
export type RoleChange =
  | { kind: "renamed"; name: string }
  | { kind: "added" | "removed"; permission: Permission }
