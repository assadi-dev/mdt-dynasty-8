import { generateRandomString } from "better-auth/crypto"

import { Conflict } from "@/core/http/http-errors"
import { RolesServicesImpl } from "@/features/roles/services"
import { joinFullName } from "@/lib/full-name"
import {
  ForbiddenError,
  InvalidPasswordError,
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

// Session ouverte d'un compte actif, sinon UnauthenticatedError.
async function requireActiveSession() {
  const session = await AccountsReadRepositoriesImpl.findCurrentSession()
  if (!session || isBlockedFactory(session.user)) {
    throw new UnauthenticatedError()
  }
  return session
}

export const AccountsServicesImpl: AccountsServices = {
  async getCurrentUser() {
    const session = await AccountsReadRepositoriesImpl.findCurrentSession()
    if (!session) return null
    // Défense en profondeur : la connexion est déjà refusée par le hook de session.
    if (isBlockedFactory(session.user)) return null
    const [role, employee] = await Promise.all([
      session.user.roleId
        ? RolesServicesImpl.getById(session.user.roleId)
        : null,
      AccountsReadRepositoriesImpl.findEmployeeByUserId(session.user.id),
    ])
    const currentUser: CurrentUser = {
      id: session.user.id,
      // Le nom de la fiche employé fait foi ; `user.name` en est le miroir (synchronisé à
      // chaque modification) et ne sert qu'à défaut de fiche.
      name: employee ? joinFullName(employee) : session.user.name,
      email: session.user.email,
      role,
    }
    return currentUser
  },

  async requireUser() {
    const currentUser = await AccountsServicesImpl.getCurrentUser()
    if (!currentUser) throw new UnauthenticatedError()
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
    // Le compte et sa fiche employé se créent ensemble. `user.name` reprend le format
    // « prénom nom » de la fiche ; les champs facultatifs vides ne s'écrivent pas (null).
    const { employee } = result.data
    await AccountsWriteRepositoriesImpl.createWithPassword(
      {
        name: joinFullName(employee),
        email: result.data.email,
        roleId: admin.id,
      },
      result.data.password ?? temporaryPassword!,
      {
        firstName: employee.firstName,
        lastName: employee.lastName,
        gender: employee.gender,
        birthDate: employee.birthDate || null,
        phone: employee.phone,
        iban: employee.iban || null,
      }
    )
    return { email: result.data.email, temporaryPassword }
  },

  async getMyAccount() {
    const session = await requireActiveSession()
    return {
      memberSince: session.user.createdAt,
      lastSignInAt: session.session.createdAt,
      passwordChangedAt:
        await AccountsReadRepositoriesImpl.findPasswordChangedAt(
          session.user.id
        ),
    }
  },

  async changeEmail(dto) {
    const result = accountsValidator.validateChangeEmail(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    const { newEmail, currentPassword } = result.data
    if (newEmail === currentUser.email.toLowerCase()) {
      throw new Conflict("C'est déjà l'adresse e-mail de votre compte.")
    }
    // Le mot de passe d'abord : sans lui, on ne révèle pas si une adresse est déjà prise.
    const passwordIsValid =
      await AccountsReadRepositoriesImpl.verifyCurrentPassword(currentPassword)
    if (!passwordIsValid) throw new InvalidPasswordError()
    if (await AccountsReadRepositoriesImpl.existsByEmail(newEmail)) {
      throw new Conflict("Cette adresse e-mail est déjà utilisée.")
    }
    await AccountsWriteRepositoriesImpl.updateEmail(currentUser.id, newEmail)
    return { email: newEmail }
  },

  async signOutEverywhere() {
    await AccountsServicesImpl.requireUser()
    await AccountsWriteRepositoriesImpl.revokeAllSessions()
  },

  async deleteMyAccount(dto) {
    const result = accountsValidator.validateDeleteMyAccount(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    // Règle « dernier Admin » : le dernier compte du rôle système ne disparaît pas, sinon
    // plus personne ne gère l'application. Vérifiée avant le mot de passe : elle ne dépend
    // que du compte lui-même et évite de faire saisir un secret pour rien.
    const { role } = currentUser
    if (
      role?.kind === "system" &&
      (await AccountsReadRepositoriesImpl.countByRoleId(role.id)) <= 1
    ) {
      throw new Conflict(
        "Vous êtes le seul Admin : le dernier compte Admin ne peut pas être supprimé."
      )
    }
    const passwordIsValid =
      await AccountsReadRepositoriesImpl.verifyCurrentPassword(
        result.data.currentPassword
      )
    if (!passwordIsValid) throw new InvalidPasswordError()
    await AccountsWriteRepositoriesImpl.deleteAccount(currentUser.id)
  },

  async syncMyAccountName(person) {
    const currentUser = await AccountsServicesImpl.requireUser()
    await AccountsWriteRepositoriesImpl.updateName(
      currentUser.id,
      joinFullName(person)
    )
  },
}
