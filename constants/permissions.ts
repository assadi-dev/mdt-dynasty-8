import {
  actionsOf,
  resourceOf,
  wildcardOf,
  type ActionPermission,
  type Permission,
  type Resource,
} from "@/features/roles/entities/permissions"

// Le catalogue des actions (`PERMISSION_CATALOG`) vu par l'interface de la page « Rôles &
// permissions » : à quelle page de l'app répond chaque ressource, dans quelle section du menu, et
// comment s'écrit chaque action. Le catalogue reste la source ; ce fichier n'y ajoute que des
// libellés. `constants/tests/permissions.test.ts` échoue si une ressource du catalogue n'a pas de
// page ici : une nouvelle feature ajoute donc sa ligne en même temps que ses actions.

export type PermissionPage = {
  resource: Resource
  // Le nom de la page, comme dans le menu (ou le nom de la donnée, tant que la page n'existe pas).
  label: string
}

export type PermissionSection = {
  label: string
  pages: PermissionPage[]
}

// Les sections reprennent le menu de la maquette, dans son ordre. « Plugins » porte les accès des extensions
// branchées sur l'application (le serveur MCP des assistants IA).
export const PERMISSION_SECTIONS: PermissionSection[] = [
  {
    label: "Tableau de bord",
    pages: [
      { resource: "dashboard", label: "Tableau de bord" },
      { resource: "transaction-stats", label: "Statistiques des transactions" },
      { resource: "link", label: "Liens utiles" },
    ],
  },
  {
    label: "Agence immobilière",
    pages: [
      { resource: "property", label: "Catalogue des biens" },
      { resource: "property-type", label: "Types de biens" },
      { resource: "property-category", label: "Catégories de biens" },
      { resource: "transaction-type", label: "Types de transaction" },
      { resource: "zone", label: "Zones" },
      { resource: "client", label: "Clients" },
      { resource: "transaction", label: "Locations - Ventes" },
      { resource: "available-properties", label: "Biens disponibles" },
    ],
  },
  {
    label: "Gestion de l'entreprise",
    pages: [
      { resource: "employee", label: "Employés" },
      { resource: "decorator", label: "Décorateurs" },
      { resource: "charges", label: "Marges, taxes et secteurs" },
      { resource: "tax", label: "Taxes" },
      { resource: "manage-property", label: "Biens" },
      { resource: "manage-catalog", label: "Gestion du catalogue" },
      {
        resource: "manage-property-types-and-categories",
        label: "Types et catégories de biens",
      },
      { resource: "manage-property-exceptions", label: "Gestion des biens" },
    ],
  },
  {
    label: "Plugins",
    pages: [{ resource: "mcp", label: "MCP" }],
  },
  {
    label: "Administration",
    pages: [
      { resource: "account", label: "Comptes" },
      { resource: "role", label: "Rôles & permissions" },
      { resource: "audit-log", label: "Journal d'audit" },
    ],
  },
]

export const PERMISSION_PAGES = PERMISSION_SECTIONS.flatMap(
  (section) => section.pages
)

// Le libellé d'une action : le même pour toutes les pages, sauf exception (`ACTION_LABEL_OVERRIDES`).
const ACTION_LABELS: Record<string, string> = {
  // `<page>:*` : toutes les actions de la page, celles à venir comprises.
  "*": "Contrôle total",
  read: "Voir",
  "read-all": "Voir tout",
  create: "Ajouter",
  update: "Modifier",
  delete: "Supprimer",
  "update-photo": "Photo",
  "read-team-stats": "Stats équipe",
  publish: "Publier",
  suspend: "Suspendre",
  unsuspend: "Lever la suspension",
  ban: "Bannir",
  unban: "Lever le bannissement",
  "reset-password": "Réinitialiser le mot de passe",
  "revoke-sessions": "Déconnecter partout",
  "assign-role": "Attribuer un rôle",
  "update-availability": "Modifier la disponibilité",
  "update-photos": "Modifier les photos",
  "update-works": "Réalisations",
  "update-documents": "Documents",
  "update-death-status": "Déclarer un décès",
  "upload-photo": "upload photo",
  "upload-documents": "upload documents",
  "audit-log": "Journal d'audit",
  export: "Exporter",
  purge: "Purger",
  restore: "Restaurer",
  populate: "Peupler",
  run: "Lancer",
  // `mcp:write` : les outils de l'assistant IA qui modifient des données.
  write: "Modifier des données",
}

const ACTION_LABEL_OVERRIDES: Partial<Record<Permission, string>> = {
  "account:create": "Créer",
}

export function actionLabel(permission: Permission) {
  const [, action] = permission.split(":")
  return ACTION_LABEL_OVERRIDES[permission] ?? ACTION_LABELS[action] ?? action
}

export function pageLabel(resource: Resource) {
  return (
    PERMISSION_PAGES.find((page) => page.resource === resource)?.label ??
    resource
  )
}

// Les actions d'une ressource, dans l'ordre du catalogue (`read` d'abord), sans son contrôle total.
export const permissionsOf: (resource: Resource) => ActionPermission[] =
  actionsOf

export { resourceOf, wildcardOf }
