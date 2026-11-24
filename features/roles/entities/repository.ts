import type {
  RolePermissionsSqlInfer,
  RolesSqlInfer,
  RolesSqlInsert,
} from "@/db/schemas"

import type { RoleMember } from "../dto/schema"

export interface IRolesReadRepository {
  findById(id: string): Promise<RolesSqlInfer | null>
  findByKind(kind: RolesSqlInfer["kind"]): Promise<RolesSqlInfer | null>
  findByKindAndName(
    kind: RolesSqlInfer["kind"],
    name: string
  ): Promise<RolesSqlInfer | null>
  // Un rôle non supprimé qui porte ce nom (sans tenir compte de la casse), pour garder les noms
  // uniques.
  findByName(name: string): Promise<RolesSqlInfer | null>
  // Tous les rôles, du plus haut rang (1) au plus bas, puis par nom.
  findAll(): Promise<RolesSqlInfer[]>
  findPermissions(
    roleId: string
  ): Promise<RolePermissionsSqlInfer["permission"][]>
  // Le nombre de membres de chaque rôle, par id de rôle ; un rôle sans membre est absent.
  countMembersByRole(): Promise<Record<string, number>>
  // Les fiches employé non supprimées dont le compte (non archivé) porte ce rôle, par nom.
  findMembers(roleId: string): Promise<RoleMember[]>
}

export type RolesSqlUpdate = Partial<Pick<RolesSqlInsert, "name">>

export interface IRolesWriteRepository {
  // Crée le rôle tel quel (le seed lui donne son `kind`) au rang `level` : les rôles de ce rang et
  // des suivants descendent d'un rang s'il est pris. Une seule transaction.
  create(
    data: RolesSqlInsert,
    permissions: RolePermissionsSqlInfer["permission"][]
  ): Promise<RolesSqlInfer>
  // Crée un rôle `custom` au rang `level` : les rôles de ce rang et des suivants descendent
  // d'un rang. Une seule transaction (le rang est unique parmi les rôles non supprimés).
  createAtLevel(
    data: Pick<RolesSqlInsert, "name" | "level">,
    permissions: RolePermissionsSqlInfer["permission"][]
  ): Promise<RolesSqlInfer>
  // Modifie le nom et/ou remplace toutes les permissions du rôle. null si le rôle n'existe plus.
  update(
    id: string,
    data: RolesSqlUpdate,
    permissions?: RolePermissionsSqlInfer["permission"][]
  ): Promise<RolesSqlInfer | null>
  // Supprime le rôle (suppression douce) et referme le trou laissé dans les rangs. Une seule
  // transaction. false si le rôle n'existe plus. Ne déplace aucun compte : le service refuse d'abord un
  // rôle qui a des membres.
  remove(id: string): Promise<boolean>
  // Ajoute ces permissions au rôle sans toucher à celles qu'il a déjà : une clé déjà présente est
  // ignorée, aucune n'est retirée. Une seule requête.
  addPermissions(
    roleId: string,
    permissions: RolePermissionsSqlInfer["permission"][]
  ): Promise<void>
  // Renomme la ressource de toutes les permissions `from:<action>` en `to:<action>` (contrôle total
  // `from:*` compris), tous rôles confondus. Un rôle qui a déjà la nouvelle clé la garde (pas de
  // doublon). Une seule transaction ; renvoie le nombre de lignes converties.
  renameResource(from: string, to: string): Promise<number>
}
