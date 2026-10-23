import { z } from "zod"

import { PERMISSION_KEYS } from "../entities/permissions"

// Une action (`link:read`) ou le contrôle total d'une ressource (`link:*`).
export const permissionSchema = z.enum(PERMISSION_KEYS)

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  // 0 = le niveau le plus haut (Admin).
  level: z.number().int().nonnegative(),
  kind: z.enum(["system", "default", "custom"]),
  permissions: z.array(permissionSchema),
})

export type Role = z.infer<typeof RoleSchema>

// Un rôle sans ses permissions : ce qu'une liste ou un choix de grade affiche.
export const RoleSummarySchema = RoleSchema.pick({
  id: true,
  name: true,
  level: true,
  kind: true,
})

export type RoleSummary = z.infer<typeof RoleSummarySchema>

export const permissionsSchema = z.array(z.string())

export type PermissionsDto = z.infer<typeof permissionsSchema>

// ---------------------------------------------------------------------------------------------
// Page « Rôles & permissions » (cf. `decisions/page-roles.md`).

export const ROLE_NAME_MAX_LENGTH = 40

// Un rôle tel que la page l'affiche : ses permissions, le nombre de comptes qui le portent, et
// `editable`, ce que l'utilisateur connecté a le droit de modifier (`RolesServicesImpl.canManage`,
// calculé côté serveur : la règle de rang ne se recopie pas dans l'interface).
export const RoleListItemSchema = RoleSchema.extend({
  memberCount: z.number().int().nonnegative(),
  editable: z.boolean(),
})

export type RoleListItem = z.infer<typeof RoleListItemSchema>

// Les rôles sont peu nombreux et tous affichés (panneau de gauche) : la liste n'est pas paginée,
// comme `GET /employees/grades`.
export const RoleCollectionSchema = z.array(RoleListItemSchema)

// Un membre d'un rôle : la fiche employé dont le compte porte ce rôle. Aucune donnée RH.
export const RoleMemberSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
})

export type RoleMember = z.infer<typeof RoleMemberSchema>

export const RoleMembersSchema = z.array(RoleMemberSchema)

export const roleIdSchema = z.string().trim().min(1, "Rôle introuvable.")

const roleNameField = z
  .string()
  .trim()
  .min(1, "Saisissez le nom du rôle.")
  .max(
    ROLE_NAME_MAX_LENGTH,
    `Trop long (${ROLE_NAME_MAX_LENGTH} caractères au plus).`
  )

// Création : le nom, le rôle sous lequel placer le nouveau (il prend le rang suivant, les rôles
// plus bas descendent d'un rang), et facultativement un rôle dont on reprend les actions.
export const createRoleSchema = z.object({
  name: roleNameField,
  afterRoleId: roleIdSchema,
  copyFromRoleId: roleIdSchema.optional(),
})

export type CreateRoleDto = z.input<typeof createRoleSchema>

// Modification partielle : le nom et/ou la liste COMPLÈTE des actions (remplace l'ancienne).
export const updateRoleSchema = z
  .object({
    name: roleNameField,
    permissions: z
      .array(permissionSchema)
      .transform((permissions) => [...new Set(permissions)]),
  })
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateRoleDto = z.input<typeof updateRoleSchema>

// Suppression : le rôle que reçoivent les membres, obligatoire quand il y en a (un compte ne peut
// pas rester sans rôle). Venu de la query string (`?reassignToId=`).
export const deleteRoleSchema = z.object({
  reassignToId: roleIdSchema.optional(),
})

export type DeleteRoleDto = z.input<typeof deleteRoleSchema>
