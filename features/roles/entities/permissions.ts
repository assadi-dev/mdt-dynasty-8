// Catalogue des actions du RBAC : source unique, définie dans le code. Personne ne crée
// d'action depuis l'UI. Chaque feature ajoute ici ses actions quand elle est construite.
// Toute action implique `<resource>:read` (cf. RolesServicesImpl.withImpliedRead).
export const PERMISSION_CATALOG = {
  account: [
    "read",
    "create",
    "delete",
    "suspend",
    "unsuspend",
    "ban",
    "unban",
    "reset-password",
    "revoke-sessions",
    "assign-role",
  ],
  client: [
    "read",
    "create",
    "update",
    "delete",
    "update-documents",
    "update-death-status",
  ],
  property: [
    "read",
    "create",
    "update",
    "delete",
    "update-availability",
    "publish",
    "update-photos",
  ],
  "property-type": ["read", "create", "update", "delete"],
  "property-category": ["read", "create", "update", "delete"],
  "transaction-type": ["read", "create", "update", "delete"],
  // L'accès à la page « Biens » du menu « Gestion de l'entreprise » (`/dashboard/properties`) : le lien du menu. Ce que l'on y fait
  // reste gouverné par `property:*`, que l'API vérifie.
  "manage-property": ["read"],
  "manage-property-exceptions": ["read", "create", "update", "delete"],
  "manage-catalog": ["read", "create", "update", "delete"],
  // L'accès à la page « Types et catégories » (`/dashboard/property-types-and-categories`) : lien du menu et
  // lecture de la page. Ce que l'on y fait reste gouverné par `property-type:*` et `property-category:*`,
  // que l'API vérifie (les formulaires de bien les lisent sans passer par cette page).
  "manage-property-types-and-categories": ["read"],
  tax: ["read", "create", "update", "delete"],
  zone: ["read", "create", "update", "delete"],
  employee: [
    "read",
    "create",
    "update",
    "update-photo",
    "delete",
    "suspend",
    "unsuspend",
  ],
  role: ["read", "create", "update", "delete"],
  dashboard: ["read", "read-team-stats"],
  // `publish` : rendre un lien public (visible par toute l'équipe) et gérer les liens publics.
  link: ["read", "create", "update", "delete", "publish"],
  // Les locations et ventes (page « Locations - Ventes », feature `transactions/`).
  transaction: ["read", "create", "update", "delete"],
  "available-properties": [
    "read",
    "create",
    "update",
    "delete",
    "update-availability",
    "publish",
  ],
  // Le journal d'audit (feature `audit/`). `read` : **ses propres** actions (« Mes activités ») ; `read-all` : tout le journal de
  // l'agence (la page « Journal d'audit ») — le nom est `read-all` et non `read:all`, la clé se découpe sur `:` ; `delete`, `purge` et
  // `restore` sont réservées au système (`SYSTEM_ONLY_PERMISSIONS`). Cf. `decisions/historique-des-actions.md`.
  "audit-log": ["read", "read-all", "export", "delete", "purge", "restore"],
  // `update-works` : ajouter, retirer et réordonner les réalisations (les voir ne demande que `read`).
  decorator: [
    "read",
    "create",
    "update",
    "delete",
    "update-photo",
    "update-works",
  ],
  charges: ["read", "create", "update", "delete"],
  // Le suivi des revenus des transactions (`transaction_stats`, feature `transaction-stats/`). `populate` crée
  // les lignes qui manquent : réservée au système (`SYSTEM_ONLY_PERMISSIONS`).
  "transaction-stats": ["read", "populate"],
  // La reprise des données de la V1 (feature `imports/`) : `run` écrit l'historique d'une autre source (dates, vendeur,
  // prix figés), ce qu'aucune route ordinaire ne permet. Réservée au système (`SYSTEM_ONLY_PERMISSIONS`).
  import: ["run"],
  // Les assistants IA (feature `mcp/`) : `read` ouvre tout l'accès au serveur MCP (`POST /api/mcp`, la page `/autorisation`,
  // l'onglet « MCP » de Mon profil et son jeton d'accès). `write` permet en plus à l'assistant d'appeler les outils qui
  // modifient des données (le statut des locations et ventes) : la permission de la donnée modifiée (`transaction:update`)
  // reste exigée. Aucun rôle par défaut ne les reçoit (`OPT_IN_RESOURCES`).
  mcp: ["read", "write"],
} as const

export type Resource = keyof typeof PERMISSION_CATALOG

// Les ressources renommées : ancienne clé → nouvelle. Les lignes `role_permissions` qui portent encore
// l'ancienne clé sont converties par `RolesServicesImpl.renameLegacyPermissions` (appelée par le seed),
// pour qu'un renommage ne retire aucun droit. À retirer une fois tous les environnements passés.
export const RENAMED_RESOURCES = {
  "sale-location": "transaction",
} as const satisfies Record<string, Resource>

// Une action précise : `link:read`.
export type ActionPermission = {
  [R in Resource]: `${R}:${(typeof PERMISSION_CATALOG)[R][number]}`
}[Resource]

// Le contrôle total d'une ressource : `link:*`. Il accorde toutes ses actions, celles qu'une feature
// ajoutera plus tard comprises. Stocké tel quel en base, il se déplie à la lecture (`expandPermissions`)
// pour que chaque vérification (`hasPermission`) continue de chercher une action précise.
export type WildcardPermission = `${Resource}:*`

// Une clé de la table `role_permissions`, et de la liste d'un rôle.
export type Permission = ActionPermission | WildcardPermission

export const ALL_PERMISSIONS = Object.entries(PERMISSION_CATALOG).flatMap(
  ([resource, actions]) => actions.map((action) => `${resource}:${action}`)
) as [ActionPermission, ...ActionPermission[]]

export const WILDCARD_PERMISSIONS = Object.keys(PERMISSION_CATALOG).map(
  (resource) => `${resource}:*`
) as [WildcardPermission, ...WildcardPermission[]]

// Toutes les clés qu'un rôle peut porter : les actions d'abord, puis les contrôles totaux. C'est
// l'ordre des listes rendues par l'API.
export const PERMISSION_KEYS: readonly [Permission, ...Permission[]] = [
  ...ALL_PERMISSIONS,
  ...WILDCARD_PERMISSIONS,
]

// Réservées au rôle système : un autre rôle ne lance pas le peuplement du suivi des transactions, ne
// reprend pas les données de la V1 et ne purge pas le journal. `role:delete` n'en fait plus partie
// (décidé le 24/11/2026) : un rôle qui la possède supprime les rôles de rang inférieur sans membre.
export const SYSTEM_ONLY_PERMISSIONS: readonly ActionPermission[] = [
  "transaction-stats:populate",
  "import:run",
  "audit-log:delete",
  "audit-log:purge",
  "audit-log:restore",
]

// Les ressources qu'aucun rôle par défaut ne reçoit au seed, Patron compris : seul le rôle système les a tant
// qu'elles n'ont pas été accordées depuis la page Rôles. Contrairement à `SYSTEM_ONLY_PERMISSIONS`, elles s'accordent
// comme les autres.
export const OPT_IN_RESOURCES: readonly Resource[] = ["mcp"]

export function isWildcard(
  permission: Permission
): permission is WildcardPermission {
  return permission.endsWith(":*")
}

export function resourceOf(permission: Permission) {
  return permission.split(":")[0] as Resource
}

export function wildcardOf(resource: Resource) {
  return `${resource}:*` as WildcardPermission
}

// Les actions d'une ressource, dans l'ordre du catalogue (`read` d'abord).
export function actionsOf(resource: Resource) {
  return PERMISSION_CATALOG[resource].map(
    (action) => `${resource}:${action}` as ActionPermission
  )
}

// Une liste de clés remise dans l'ordre de `PERMISSION_KEYS`, sans doublon.
export function sortPermissions(permissions: Iterable<Permission>) {
  const wanted = new Set(permissions)
  return PERMISSION_KEYS.filter((permission) => wanted.has(permission))
}

// Les actions précises d'une liste, contrôles totaux dépliés.
export function actionsIn(permissions: readonly Permission[]) {
  return ALL_PERMISSIONS.filter((action) =>
    permissions.some(
      (permission) =>
        permission === action ||
        (isWildcard(permission) &&
          resourceOf(permission) === resourceOf(action))
    )
  )
}

// La liste telle que les vérifications la lisent : chaque contrôle total reste dans la liste (l'éditeur
// en a besoin pour cocher sa case) et ses actions s'y ajoutent.
export function expandPermissions(permissions: readonly Permission[]) {
  return sortPermissions([...permissions, ...actionsIn(permissions)])
}

// La liste telle qu'on la stocke : les actions que couvre un contrôle total n'ont pas de ligne, pour
// que ses futures actions soient couvertes sans migration.
export function collapsePermissions(permissions: readonly Permission[]) {
  const covered = new Set(
    permissions.filter(isWildcard).map((permission) => resourceOf(permission))
  )
  return sortPermissions(
    permissions.filter(
      (permission) =>
        isWildcard(permission) || !covered.has(resourceOf(permission))
    )
  )
}

// Une action réservée au système, ou un contrôle total qui en emporterait une (`audit-log:*` comprend
// `audit-log:purge`) : elle ne se range dans aucun autre rôle.
export function isSystemOnlyPermission(permission: Permission) {
  return actionsIn([permission]).some((action) =>
    SYSTEM_ONLY_PERMISSIONS.includes(action)
  )
}

// Ce qu'un utilisateur qui possède `granted` peut accorder ou retirer : ses actions, hors celles du
// système, et le contrôle total d'une ressource dont il possède toutes les actions.
export function grantablePermissions(granted: readonly Permission[]) {
  const actions = actionsIn(granted).filter(
    (action) => !SYSTEM_ONLY_PERMISSIONS.includes(action)
  )
  const wildcards = WILDCARD_PERMISSIONS.filter((wildcard) =>
    actionsOf(resourceOf(wildcard)).every((action) => actions.includes(action))
  )
  return sortPermissions([...actions, ...wildcards])
}
