import type {
  CreateRoleDto,
  Role,
  RoleListItem,
  RoleMember,
  UpdateRoleDto,
} from "../dto/schema"
import type { Permission } from "./permissions"

export type RoleRef = Pick<Role, "level" | "kind">

// Ce que `completeDefaultPermissions` a ajouté à un rôle par défaut (vide quand il était à jour).
export type DefaultRoleCompletion = { name: string; added: Permission[] }

// Les cinq premières méthodes sont des règles pures ou des lectures sans droit : l'appelant
// contrôle les accès (`accounts`, `employees`). Les cinq dernières servent la page « Rôles &
// permissions » : chacune vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError).
export type RolesServices = {
  getById(id: string): Promise<Role | null>
  // Tous les rôles avec leurs permissions, du plus haut rang au plus bas. Aucune permission
  // vérifiée : c'est l'appelant qui contrôle les droits (cf. `EmployeesServicesImpl.grades`).
  list(): Promise<Role[]>
  hasPermission(granted: readonly Permission[], required: Permission): boolean
  withImpliedRead(permissions: readonly Permission[]): Permission[]
  canManage(actor: RoleRef, target: RoleRef): boolean
  canGrant(
    actor: RoleRef & { permissions: readonly Permission[] },
    requested: readonly Permission[]
  ): boolean
  seedDefaults(): Promise<{
    admin: Role
    patron: Role
    manager: Role
    employee: Role
  }>
  // Convertit les permissions enregistrées sous une ancienne clé de ressource (`RENAMED_RESOURCES`) en
  // la nouvelle, pour qu'un renommage ne retire aucun droit. Idempotente, sans permission vérifiée
  // (appelée par le seed). Renvoie le nombre de lignes converties.
  renameLegacyPermissions(): Promise<number>
  // Peuple `role_permissions` des rôles par défaut déjà en base (Patron, Manageur, Employé) : pour chaque
  // ressource de leurs permissions de départ sur laquelle le rôle n'a encore aucune ligne (ressource ajoutée au
  // catalogue après sa création, rôle vide), ajoute ces permissions. N'en retire ni n'en remplace aucune, ne
  // touche ni l'Admin (tout le catalogue par construction) ni les rôles `custom`, et ignore un rôle par défaut
  // absent (c'est `seedDefaults` qui le crée). Idempotente, sans permission vérifiée (appelée par le seed).
  completeDefaultPermissions(): Promise<DefaultRoleCompletion[]>

  // `role:read`. Tous les rôles, du plus haut rang au plus bas, avec leur nombre de membres et
  // ce que l'utilisateur peut en modifier (`editable`).
  collections(): Promise<RoleListItem[]>
  // `role:read`. Les membres du rôle. Lève NotFound.
  members(id: string): Promise<RoleMember[]>
  // `role:create`. Crée un rôle `custom` juste sous `afterRoleId` (les rôles plus bas descendent
  // d'un rang), avec les actions de `copyFromRoleId` si fourni. Lève NotFound, Forbidden (sous un
  // rang plus haut que le sien, action qu'on ne possède pas), Conflict (nom déjà pris).
  create(dto: CreateRoleDto): Promise<RoleListItem>
  // `role:update`. Modification partielle : le nom (rôles `custom` seulement) et/ou la liste
  // complète des actions. Lève NotFound, Forbidden (rôle de rang égal ou supérieur, action qu'on
  // ne possède pas, action réservée au système), Conflict (nom déjà pris, nom d'un rôle par défaut).
  update(id: string, dto: UpdateRoleDto): Promise<RoleListItem>
  // `role:delete`. Suppression douce, d'un rôle de rang inférieur au sien (rôles par défaut compris, jamais
  // l'Admin) et **sans membre** : aucune réaffectation. Lève NotFound, Forbidden, Conflict (des membres
  // ont encore ce rôle).
  delete(id: string): Promise<void>
}
