import { generateRandomString } from "better-auth/crypto"

import { Conflict } from "@/core/http/http-errors"
import { RolesServicesImpl } from "@/features/roles/services"
import {
  ForbiddenError,
  PasswordChangeRequiredError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { CurrentUser } from "./dto/schema"
import { accountsValidator } from "./dto/validator"
import type { AccountsServices } from "./entities/services"
import type { AuthSessionPayload } from "./entities/type"
import { AccountsReadRepositoriesImpl } from "./repositories/read"
import { AccountsWriteRepositoriesImpl } from "./repositories/write"

function isBlockedFactory(user: AuthSessionPayload["user"], now = new Date()) {
  if (user.archivedAt) return true
  if (!user.banned) return false
  return !(user.banExpires instanceof Date) || user.banExpires > now
}

// Mot de passe temporaire : 20 caractères alphanumériques, source cryptographique.
function temporaryPasswordFactory() {
  return generateRandomString(20, "a-z", "A-Z", "0-9")
}

export const AccountsServicesImpl: AccountsServices = {
  async getCurrentUser() {
    const session = await AccountsReadRepositoriesImpl.findCurrentSession()
    if (!session) return null
    // Défense en profondeur : la connexion est déjà refusée par le hook de session.
    if (isBlockedFactory(session.user)) return null
    const role = session.user.roleId
      ? await RolesServicesImpl.getById(session.user.roleId)
      : null
    const currentUser: CurrentUser = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      mustChangePassword: session.user.mustChangePassword ?? false,
      role,
    }
    return currentUser
  },

  async requireUser() {
    const currentUser = await AccountsServicesImpl.getCurrentUser()
    if (!currentUser) throw new UnauthenticatedError()
    if (currentUser.mustChangePassword) throw new PasswordChangeRequiredError()
    return currentUser
  },

  async requirePermission(permission) {
    const currentUser = await AccountsServicesImpl.requireUser()
    const granted = currentUser.role?.permissions ?? []
    if (!RolesServicesImpl.hasPermission(granted, permission)) {
      throw new ForbiddenError(permission)
    }
    return currentUser
  },

  async hasAdminAccount() {
    return AccountsReadRepositoriesImpl.existsWithSystemRole()
  },

  async bootstrapAdmin(dto) {
    const result = accountsValidator.validateBootstrapAdmin(dto)
    if (!result.success) throw new ValidationError(result.error)
    const { admin } = await RolesServicesImpl.seedDefaults()
    if ((await AccountsReadRepositoriesImpl.countByRoleId(admin.id)) > 0) {
      throw new Conflict("Un compte Admin existe déjà : bootstrap refusé.")
    }
    const temporaryPassword = result.data.password
      ? null
      : temporaryPasswordFactory()
    await AccountsWriteRepositoriesImpl.createWithPassword(
      {
        name: result.data.name,
        email: result.data.email,
        roleId: admin.id,
        mustChangePassword: temporaryPassword !== null,
      },
      result.data.password ?? temporaryPassword!
    )
    return { email: result.data.email, temporaryPassword }
  },
}
