import { AsyncLocalStorage } from "node:async_hooks"

import { Conflict } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { toFullName } from "@/lib/full-name"
import { toMediaUrl } from "@/lib/media-url"
import {
  ForbiddenError,
  InvalidPasswordError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { generateTemporaryPassword } from "@/lib/temporary-password"

import type { Account, CurrentUser } from "./dto/schema"
import { accountsValidator } from "./dto/validator"
import type { AccountRow } from "./entities/repository"
import type { AccountsServices } from "./entities/services"
import type { AuthSessionPayload } from "./entities/type"
import { AccountsReadRepositoriesImpl } from "./repositories/read"
import { AccountsWriteRepositoriesImpl } from "./repositories/write"

// L'utilisateur au nom duquel s'exécute la requête en cours, quand elle ne porte pas de cookie de session : un
// assistant IA (serveur MCP) s'authentifie par un jeton OAuth dont le serveur a vérifié la signature, l'audience
// et l'expiration. Posé par `runAsUser`, lu seulement par `getCurrentUser` : les actions sensibles du compte
// (mot de passe, sessions, suppression) passent par `requireActiveSession`, qui exige toujours le cookie.
const delegatedUserId = new AsyncLocalStorage<string>()

// Un compte archivé ou suspendu (table `employee_suspensions`) n'a plus d'accès, même avec une
// session déjà ouverte : le hook de session ne refuse que la connexion.
async function isBlocked(user: AuthSessionPayload["user"]) {
  if (user.archivedAt) return true
  return AccountsReadRepositoriesImpl.hasActiveSuspension(user.id)
}

// Session ouverte d'un compte actif, sinon UnauthenticatedError.
async function requireActiveSession() {
  const session = await AccountsReadRepositoriesImpl.findCurrentSession()
  if (!session || (await isBlocked(session.user))) {
    throw new UnauthenticatedError()
  }
  return session
}

// L'événement du journal d'audit pour une action du titulaire sur **son propre** compte : il est l'auteur et la cible, sans libellé
// (l'auteur suffit, et le nom d'un compte supprimé ne reste pas figé dans le journal). Pas d'adresse e-mail, ni ancienne ni nouvelle : le
// journal ne garde que l'événement (`decisions/historique-des-actions.md`).
function selfEventFactory(
  currentUser: CurrentUser,
  action:
    | "account.password-changed"
    | "account.email-changed"
    | "account.sessions-revoked"
    | "account.deleted"
): RecordAuditDto {
  return {
    authorId: currentUser.employeeId,
    action,
    targetId: currentUser.id,
    targetLabel: null,
  }
}

// Une ligne de la liste : l'identité de la fiche, le reste du compte.
function accountFactory(row: AccountRow): Account {
  return {
    id: row.account.id,
    employeeId: row.employee.id,
    firstName: row.employee.firstName,
    lastName: row.employee.lastName,
    photoUrl: row.photoKey ? toMediaUrl(row.photoKey) : null,
    email: row.account.email,
    role: row.role,
    suspended: row.suspended,
    lastSignInAt: row.lastSignInAt,
    createdAt: row.account.createdAt,
  }
}

export const AccountsServicesImpl: AccountsServices = {
  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("account:read")
    const result = accountsValidator.validateList(query)
    if (!result.success) throw new ValidationError(result.error)
    const { rows, total } = await AccountsReadRepositoriesImpl.findPage(
      result.data
    )
    return toPaginated(rows.map(accountFactory), total, result.data)
  },

  async getCurrentUser() {
    // Un jeton d'assistant IA (`runAsUser`) désigne le compte par son identifiant ; sinon, le cookie de session.
    const delegatedId = delegatedUserId.getStore()
    const user =
      delegatedId !== undefined
        ? await AccountsReadRepositoriesImpl.findUserById(delegatedId)
        : (await AccountsReadRepositoriesImpl.findCurrentSession())?.user
    if (!user) return null
    // La connexion est déjà refusée par le hook de session ; ce contrôle coupe aussi les sessions
    // ouvertes avant la suspension (leurs cookies restent valides, mais plus rien ne passe).
    if (user.archivedAt) return null
    const [role, employee, suspended] = await Promise.all([
      user.roleId ? RolesServicesImpl.getById(user.roleId) : null,
      AccountsReadRepositoriesImpl.findEmployeeByUserId(user.id),
      AccountsReadRepositoriesImpl.hasActiveSuspension(user.id),
    ])
    if (suspended) return null
    const currentUser: CurrentUser = {
      id: user.id,
      // Le nom de la fiche employé fait foi ; `user.name` en est le miroir (synchronisé à
      // chaque modification) et ne sert qu'à défaut de fiche.
      name: employee ? toFullName(employee) : user.name,
      email: user.email,
      employeeId: employee?.id ?? null,
      role,
    }
    return currentUser
  },

  async runAsUser(userId, run) {
    // Un identifiant vide ne doit jamais retomber sur le cookie : la requête n'a pas d'utilisateur.
    if (!userId) throw new UnauthenticatedError()
    return delegatedUserId.run(userId, run)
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
      : generateTemporaryPassword()
    // Le compte et sa fiche employé se créent ensemble. `user.name` reprend le format
    // « prénom nom » de la fiche ; les champs facultatifs vides ne s'écrivent pas (null).
    const { employee } = result.data
    await AccountsWriteRepositoriesImpl.createWithPassword(
      {
        name: toFullName(employee),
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
    await AuditServicesImpl.record(
      selfEventFactory(currentUser, "account.email-changed")
    )
    return { email: newEmail }
  },

  // Aucun mot de passe actuel : la session suffit. Le service ne lit donc jamais
  // `verifyCurrentPassword`, et ne compare pas non plus le nouveau mot de passe à l'actuel
  // (« doit différer ») : ce contrôle serait un oracle qui permettrait, avec une session
  // volée, de tester des mots de passe à l'infini.
  async changeMyPassword(dto) {
    const result = accountsValidator.validateChangeMyPassword(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    await AccountsWriteRepositoriesImpl.updatePassword(
      currentUser.id,
      result.data.newPassword
    )
    await AuditServicesImpl.record(
      selfEventFactory(currentUser, "account.password-changed")
    )
  },

  async signOutEverywhere() {
    const currentUser = await AccountsServicesImpl.requireUser()
    await AccountsWriteRepositoriesImpl.revokeAllSessions()
    await AuditServicesImpl.record(
      selfEventFactory(currentUser, "account.sessions-revoked")
    )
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
    await AuditServicesImpl.record(
      selfEventFactory(currentUser, "account.deleted")
    )
  },

  async recordSignIn(userId) {
    try {
      const employee =
        await AccountsReadRepositoriesImpl.findEmployeeByUserId(userId)
      await AuditServicesImpl.record({
        authorId: employee?.id ?? null,
        action: "account.sign-in",
        targetId: userId,
        targetLabel: null,
      })
    } catch (error) {
      // La connexion n'échoue jamais parce que le journal n'a pas pu s'écrire.
      console.error("[audit] Connexion non journalisée.", error)
    }
  },

  async syncMyAccountName(person) {
    const currentUser = await AccountsServicesImpl.requireUser()
    await AccountsWriteRepositoriesImpl.updateName(
      currentUser.id,
      toFullName(person)
    )
  },
}
