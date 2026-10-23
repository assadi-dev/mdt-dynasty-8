// Catalogue des actions du RBAC : source unique, définie dans le code. Personne ne crée
// d'action depuis l'UI. Chaque feature ajoute ici ses actions quand elle est construite.
// Toute action implique `<resource>:read` (cf. RolesServicesImpl.withImpliedRead).
export const PERMISSION_CATALOG = {
  account: [
    "read",
    "create",
    "delete",
    "block",
    "reset-password",
    "assign-role",
  ],
  client: ["read", "create", "update", "delete"],
  property: ["read", "create", "update", "delete"],
  "property-type": ["read", "create", "update", "delete"],
  "property-category": ["read", "create", "update", "delete"],
  "transaction-type": ["read", "create", "update", "delete"],
  employee: ["read", "create", "update", "update-photo", "delete"],
  role: ["read", "create", "update", "delete"],
  dashboard: ["read", "read-team-stats"],
  // `publish` : rendre un lien public (visible par toute l'équipe) et gérer les liens publics.
  link: ["read", "create", "update", "delete", "publish"],
} as const

export type Resource = keyof typeof PERMISSION_CATALOG

export type Permission = {
  [R in Resource]: `${R}:${(typeof PERMISSION_CATALOG)[R][number]}`
}[Resource]

export const ALL_PERMISSIONS = Object.entries(PERMISSION_CATALOG).flatMap(
  ([resource, actions]) => actions.map((action) => `${resource}:${action}`)
) as [Permission, ...Permission[]]

// Réservées au rôle système : le Patron crée et modifie des rôles, mais n'en supprime jamais.
export const SYSTEM_ONLY_PERMISSIONS: readonly Permission[] = ["role:delete"]
