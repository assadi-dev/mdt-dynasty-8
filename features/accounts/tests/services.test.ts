// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict } from "@/core/http/http-errors"
import type { UserSqlInfer } from "@/db/schemas"
import { AuditServicesImpl } from "@/features/audit/services"
import type { Role } from "@/features/roles/dto/schema"
import { RolesServicesImpl } from "@/features/roles/services"
import {
  ForbiddenError,
  InvalidPasswordError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { AuthSessionPayload } from "../entities/type"
import { AccountsReadRepositoriesImpl } from "../repositories/read"
import { AccountsWriteRepositoriesImpl } from "../repositories/write"
import { AccountsServicesImpl } from "../services"

// Le journal d'audit : l'écriture est une simulation (aucune base ici).
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { record: vi.fn(), recordMany: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  AccountsReadRepositoriesImpl: {
    findCurrentSession: vi.fn(),
    findUserById: vi.fn(),
    findPage: vi.fn(),
    findEmployeeByUserId: vi.fn(),
    hasActiveSuspension: vi.fn(),
    countByRoleId: vi.fn(),
    existsWithSystemRole: vi.fn(),
    verifyCurrentPassword: vi.fn(),
    findPasswordChangedAt: vi.fn(),
    existsByEmail: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  AccountsWriteRepositoriesImpl: {
    createWithPassword: vi.fn(),
    updateEmail: vi.fn(),
    updatePassword: vi.fn(),
    updateName: vi.fn(),
    revokeAllSessions: vi.fn(),
    deleteAccount: vi.fn(),
  },
}))
// Les repositories des rôles touchent `@/db` : on les isole aussi.
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))
vi.mock("@/features/roles/services", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/roles/services")>()
  return {
    RolesServicesImpl: {
      ...original.RolesServicesImpl,
      getById: vi.fn(),
      seedDefaults: vi.fn(),
    },
  }
})

const read = vi.mocked(AccountsReadRepositoriesImpl)
const write = vi.mocked(AccountsWriteRepositoriesImpl)
const roles = vi.mocked(RolesServicesImpl)
const audit = vi.mocked(AuditServicesImpl)

const admin: Role = {
  id: "admin",
  name: "Admin",
  level: 1,
  kind: "system",
  permissions: [],
}

const manager: Role = {
  id: "manager",
  name: "Manager",
  level: 3,
  kind: "custom",
  permissions: ["account:read", "account:suspend"],
}

function session(
  user: Partial<AuthSessionPayload["user"]> = {}
): AuthSessionPayload {
  return {
    session: {} as AuthSessionPayload["session"],
    user: {
      id: "user-id",
      name: "Weston Dominic",
      email: "dominic.weston@dynasty8.us",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      roleId: "manager",
      archivedAt: null,
      ...user,
    } as AuthSessionPayload["user"],
  }
}

// Le compte tel que la base le rend (`findUserById`), à la différence de celui de la session Better Auth.
function userRow(overrides: Partial<UserSqlInfer> = {}): UserSqlInfer {
  return {
    id: "user-id",
    name: "Weston Dominic",
    email: "dominic.weston@dynasty8.us",
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    roleId: "manager",
    archivedAt: null,
    ...overrides,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  roles.getById.mockResolvedValue(manager)
})

describe("getCurrentUser", () => {
  test("null sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()
  })

  test("null pour un compte suspendu (suspension en cours dans l'historique) ou archivé", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.hasActiveSuspension.mockResolvedValue(true)
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()
    expect(read.hasActiveSuspension).toHaveBeenCalledWith("user-id")

    read.hasActiveSuspension.mockResolvedValue(false)
    read.findCurrentSession.mockResolvedValue(
      session({ archivedAt: new Date() })
    )
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()
  })

  test("un compte archivé est refusé sans lire ni son rôle ni sa fiche ni ses suspensions", async () => {
    read.findCurrentSession.mockResolvedValue(
      session({ archivedAt: new Date() })
    )
    await AccountsServicesImpl.getCurrentUser()
    expect(read.hasActiveSuspension).not.toHaveBeenCalled()
    expect(read.findEmployeeByUserId).not.toHaveBeenCalled()
    expect(roles.getById).not.toHaveBeenCalled()
  })

  test("renvoie l'utilisateur avec son rôle et ses permissions quand aucune suspension n'est en cours (échue ou levée comprises)", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.hasActiveSuspension.mockResolvedValue(false)
    const user = await AccountsServicesImpl.getCurrentUser()
    expect(user).toMatchObject({ id: "user-id", role: manager })
  })
})

describe("runAsUser — requête sans cookie (jeton OAuth du serveur MCP)", () => {
  test("getCurrentUser lit le compte du jeton, jamais le cookie de session", async () => {
    read.findUserById.mockResolvedValue(userRow())
    read.hasActiveSuspension.mockResolvedValue(false)
    const user = await AccountsServicesImpl.runAsUser("user-id", () =>
      AccountsServicesImpl.getCurrentUser()
    )
    expect(user).toMatchObject({ id: "user-id", role: manager })
    expect(read.findUserById).toHaveBeenCalledWith("user-id")
    expect(read.findCurrentSession).not.toHaveBeenCalled()
  })

  test("les droits du rôle s'appliquent : requirePermission refuse ce que le rôle n'accorde pas", async () => {
    read.findUserById.mockResolvedValue(userRow())
    read.hasActiveSuspension.mockResolvedValue(false)
    await expect(
      AccountsServicesImpl.runAsUser("user-id", () =>
        AccountsServicesImpl.requirePermission("account:read")
      )
    ).resolves.toMatchObject({ id: "user-id" })
    await expect(
      AccountsServicesImpl.runAsUser("user-id", () =>
        AccountsServicesImpl.requirePermission("account:delete")
      )
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  test("un compte archivé, suspendu ou inconnu n'a aucun accès, jeton valide ou non", async () => {
    read.hasActiveSuspension.mockResolvedValue(false)

    read.findUserById.mockResolvedValue(userRow({ archivedAt: new Date() }))
    await expect(
      AccountsServicesImpl.runAsUser("user-id", () =>
        AccountsServicesImpl.requireUser()
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError)

    read.findUserById.mockResolvedValue(userRow())
    read.hasActiveSuspension.mockResolvedValue(true)
    await expect(
      AccountsServicesImpl.runAsUser("user-id", () =>
        AccountsServicesImpl.requireUser()
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError)

    read.findUserById.mockResolvedValue(null)
    await expect(
      AccountsServicesImpl.runAsUser("inconnu", () =>
        AccountsServicesImpl.requireUser()
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError)
  })

  test("un identifiant vide ne retombe jamais sur le cookie de session", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    await expect(
      AccountsServicesImpl.runAsUser("", () =>
        AccountsServicesImpl.getCurrentUser()
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(read.findCurrentSession).not.toHaveBeenCalled()
  })

  test("hors de runAsUser, le cookie de session reste la seule source", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.hasActiveSuspension.mockResolvedValue(false)
    await AccountsServicesImpl.getCurrentUser()
    expect(read.findUserById).not.toHaveBeenCalled()
  })
})

describe("getCurrentUser — fiche employé", () => {
  test("le nom de la fiche fait foi sur celui du compte", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findEmployeeByUserId.mockResolvedValue({
      id: "employee-id",
      firstName: "Dominic",
      lastName: "Weston",
    })
    const user = await AccountsServicesImpl.getCurrentUser()
    expect(user?.name).toBe("Dominic Weston")
    expect(user?.employeeId).toBe("employee-id")
    expect(read.findEmployeeByUserId).toHaveBeenCalledWith("user-id")
  })

  test("sans fiche : le nom du compte, et le rôle reste celui du compte", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findEmployeeByUserId.mockResolvedValue(null)
    const user = await AccountsServicesImpl.getCurrentUser()
    expect(user).toMatchObject({
      name: "Weston Dominic",
      employeeId: null,
      role: manager,
    })
  })

  test("une fiche sans nom de famille s'affiche sans espace en trop", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findEmployeeByUserId.mockResolvedValue({
      id: "employee-id",
      firstName: "Admin",
      lastName: "",
    })
    expect((await AccountsServicesImpl.getCurrentUser())?.name).toBe("Admin")
  })
})

describe("requireUser / requirePermission", () => {
  test("UnauthenticatedError sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(AccountsServicesImpl.requireUser()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("ForbiddenError si la permission manque", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    await expect(
      AccountsServicesImpl.requirePermission("account:delete")
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  test("ForbiddenError pour un compte sans rôle", async () => {
    read.findCurrentSession.mockResolvedValue(session({ roleId: null }))
    await expect(
      AccountsServicesImpl.requirePermission("account:read")
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  test("laisse passer avec la permission", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    const user = await AccountsServicesImpl.requirePermission("account:suspend")
    expect(user.id).toBe("user-id")
  })
})

describe("bootstrapAdmin", () => {
  const admin: Role = {
    id: "admin",
    name: "Admin",
    level: 1,
    kind: "system",
    permissions: [],
  }

  beforeEach(() => {
    roles.seedDefaults.mockResolvedValue({
      admin,
      patron: admin,
      manager: admin,
      employee: admin,
    })
  })

  const person = {
    firstName: "Weston",
    lastName: "Dominic",
    gender: "male" as const,
    phone: "555-0142",
    birthDate: "",
  }
  const dto = { email: "admin@dynasty8.us", employee: person }

  test("refuse s'il existe déjà un Admin", async () => {
    read.countByRoleId.mockResolvedValue(1)
    await expect(
      AccountsServicesImpl.bootstrapAdmin(dto)
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.createWithPassword).not.toHaveBeenCalled()
  })

  test("ValidationError pour une entrée invalide", async () => {
    await expect(
      AccountsServicesImpl.bootstrapAdmin({ ...dto, email: "pas-un-email" })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      AccountsServicesImpl.bootstrapAdmin({
        ...dto,
        employee: { ...person, lastName: "" },
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.createWithPassword).not.toHaveBeenCalled()
  })

  test("sans mot de passe : un mot de passe temporaire est généré", async () => {
    read.countByRoleId.mockResolvedValue(0)
    const result = await AccountsServicesImpl.bootstrapAdmin(dto)
    expect(result.temporaryPassword).toMatch(/^[A-Za-z0-9]{20}$/)
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.objectContaining({ roleId: "admin" }),
      result.temporaryPassword,
      expect.any(Object)
    )
  })

  test("crée en même temps la fiche employé, avec le rôle Admin sur le compte", async () => {
    read.countByRoleId.mockResolvedValue(0)
    await AccountsServicesImpl.bootstrapAdmin({
      ...dto,
      password: "Un-Mot-De-Passe-Long",
      employee: {
        ...person,
        gender: "female",
        birthDate: "1994-04-12",
        iban: "ASSADI",
      },
    })
    expect(write.createWithPassword).toHaveBeenCalledWith(
      { name: "Weston Dominic", email: "admin@dynasty8.us", roleId: "admin" },
      "Un-Mot-De-Passe-Long",
      {
        firstName: "Weston",
        lastName: "Dominic",
        gender: "female",
        birthDate: "1994-04-12",
        phone: "555-0142",
        iban: "ASSADI",
      }
    )
  })

  test("sans genre : refusé (ValidationError), rien n'est créé", async () => {
    read.countByRoleId.mockResolvedValue(0)
    await expect(
      AccountsServicesImpl.bootstrapAdmin({
        ...dto,
        // @ts-expect-error — le genre est obligatoire.
        employee: { ...person, gender: undefined },
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.createWithPassword).not.toHaveBeenCalled()
  })

  test("les champs facultatifs vides (date de naissance, IBAN) s'écrivent null, pas une chaîne vide", async () => {
    read.countByRoleId.mockResolvedValue(0)
    await AccountsServicesImpl.bootstrapAdmin({
      ...dto,
      password: "Un-Mot-De-Passe-Long",
    })
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.anything(),
      "Un-Mot-De-Passe-Long",
      expect.objectContaining({ gender: "male", birthDate: null, iban: null })
    )
  })

  test("user.name reprend le format « prénom nom » de la fiche, espaces retirés", async () => {
    read.countByRoleId.mockResolvedValue(0)
    await AccountsServicesImpl.bootstrapAdmin({
      ...dto,
      password: "Un-Mot-De-Passe-Long",
      employee: { ...person, firstName: "  Weston ", lastName: " Dominic " },
    })
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Weston Dominic" }),
      "Un-Mot-De-Passe-Long",
      expect.objectContaining({ firstName: "Weston", lastName: "Dominic" })
    )
  })

  test("avec mot de passe : il est utilisé tel quel, rien n'est généré", async () => {
    read.countByRoleId.mockResolvedValue(0)
    const result = await AccountsServicesImpl.bootstrapAdmin({
      ...dto,
      password: "Un-Mot-De-Passe-Long",
    })
    expect(result.temporaryPassword).toBeNull()
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.objectContaining({ roleId: "admin" }),
      "Un-Mot-De-Passe-Long",
      expect.any(Object)
    )
  })
})

describe("hasAdminAccount", () => {
  test("vrai quand un compte porte le rôle système", async () => {
    read.existsWithSystemRole.mockResolvedValue(true)
    expect(await AccountsServicesImpl.hasAdminAccount()).toBe(true)
  })

  test("faux quand aucun compte Admin n'existe", async () => {
    read.existsWithSystemRole.mockResolvedValue(false)
    expect(await AccountsServicesImpl.hasAdminAccount()).toBe(false)
  })

  test("est public : aucune session ni permission requise", async () => {
    read.existsWithSystemRole.mockResolvedValue(true)
    await AccountsServicesImpl.hasAdminAccount()
    expect(read.findCurrentSession).not.toHaveBeenCalled()
  })
})

describe("getMyAccount", () => {
  test("UnauthenticatedError sans session, ou pour un compte bloqué", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(AccountsServicesImpl.getMyAccount()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )

    read.findCurrentSession.mockResolvedValue(session())
    read.hasActiveSuspension.mockResolvedValue(true)
    await expect(AccountsServicesImpl.getMyAccount()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("renvoie l'ancienneté, la session courante et le dernier changement de mot de passe", async () => {
    const createdAt = new Date("2025-03-14T10:00:00Z")
    const signedInAt = new Date("2026-10-17T09:42:00Z")
    const changedAt = new Date("2026-07-01T08:00:00Z")
    const payload = session({ createdAt })
    payload.session = { createdAt: signedInAt } as AuthSessionPayload["session"]
    read.findCurrentSession.mockResolvedValue(payload)
    read.findPasswordChangedAt.mockResolvedValue(changedAt)

    expect(await AccountsServicesImpl.getMyAccount()).toEqual({
      memberSince: createdAt,
      lastSignInAt: signedInAt,
      passwordChangedAt: changedAt,
    })
    expect(read.findPasswordChangedAt).toHaveBeenCalledWith("user-id")
  })
})

describe("changeEmail", () => {
  const dto = {
    newEmail: "Nouvelle@Dynasty8.us",
    currentPassword: "secret-123",
  }

  beforeEach(() => {
    read.findCurrentSession.mockResolvedValue(session())
    read.verifyCurrentPassword.mockResolvedValue(true)
    read.existsByEmail.mockResolvedValue(false)
  })

  test("ValidationError pour un email invalide ou un mot de passe vide", async () => {
    await expect(
      AccountsServicesImpl.changeEmail({ ...dto, newEmail: "nope" })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      AccountsServicesImpl.changeEmail({ ...dto, currentPassword: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.updateEmail).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(AccountsServicesImpl.changeEmail(dto)).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("Conflict si l'adresse est celle du compte, sans vérifier le mot de passe", async () => {
    await expect(
      AccountsServicesImpl.changeEmail({
        ...dto,
        newEmail: "DOMINIC.weston@dynasty8.us",
      })
    ).rejects.toBeInstanceOf(Conflict)
    expect(read.verifyCurrentPassword).not.toHaveBeenCalled()
  })

  test("InvalidPasswordError si le mot de passe est faux : rien n'est écrit", async () => {
    read.verifyCurrentPassword.mockResolvedValue(false)
    await expect(AccountsServicesImpl.changeEmail(dto)).rejects.toBeInstanceOf(
      InvalidPasswordError
    )
    expect(write.updateEmail).not.toHaveBeenCalled()
  })

  test("le mot de passe est contrôlé avant l'existence de l'adresse", async () => {
    read.verifyCurrentPassword.mockResolvedValue(false)
    read.existsByEmail.mockResolvedValue(true)
    await expect(AccountsServicesImpl.changeEmail(dto)).rejects.toBeInstanceOf(
      InvalidPasswordError
    )
    expect(read.existsByEmail).not.toHaveBeenCalled()
  })

  test("Conflict si l'adresse appartient déjà à un autre compte", async () => {
    read.existsByEmail.mockResolvedValue(true)
    await expect(AccountsServicesImpl.changeEmail(dto)).rejects.toBeInstanceOf(
      Conflict
    )
    expect(write.updateEmail).not.toHaveBeenCalled()
  })

  test("enregistre l'adresse en minuscules et la renvoie", async () => {
    expect(await AccountsServicesImpl.changeEmail(dto)).toEqual({
      email: "nouvelle@dynasty8.us",
    })
    expect(read.verifyCurrentPassword).toHaveBeenCalledWith("secret-123")
    expect(write.updateEmail).toHaveBeenCalledWith(
      "user-id",
      "nouvelle@dynasty8.us"
    )
  })
})

describe("changeMyPassword", () => {
  const dto = { newPassword: "nouveau-mot-de-passe" }

  beforeEach(() => {
    read.findCurrentSession.mockResolvedValue(session())
    read.hasActiveSuspension.mockResolvedValue(false)
  })

  test("la session suffit : le mot de passe est écrit sans jamais demander l'actuel", async () => {
    await AccountsServicesImpl.changeMyPassword(dto)
    expect(write.updatePassword).toHaveBeenCalledWith(
      "user-id",
      "nouveau-mot-de-passe"
    )
    expect(read.verifyCurrentPassword).not.toHaveBeenCalled()
  })

  test("ne compare pas le nouveau mot de passe à l'actuel (ce serait un oracle pour une session volée)", async () => {
    read.verifyCurrentPassword.mockResolvedValue(true)
    await expect(
      AccountsServicesImpl.changeMyPassword(dto)
    ).resolves.toBeUndefined()
    expect(read.verifyCurrentPassword).not.toHaveBeenCalled()
    expect(write.updatePassword).toHaveBeenCalledTimes(1)
  })

  test("un mot de passe actuel glissé dans la demande est ignoré", async () => {
    read.verifyCurrentPassword.mockResolvedValue(false)
    await AccountsServicesImpl.changeMyPassword({
      ...dto,
      currentPassword: "faux",
    } as typeof dto)
    expect(read.verifyCurrentPassword).not.toHaveBeenCalled()
    expect(write.updatePassword).toHaveBeenCalledWith(
      "user-id",
      "nouveau-mot-de-passe"
    )
  })

  test("le compte modifié est celui de la session, jamais un autre", async () => {
    read.findCurrentSession.mockResolvedValue(session({ id: "autre-id" }))
    await AccountsServicesImpl.changeMyPassword(dto)
    expect(write.updatePassword).toHaveBeenCalledWith(
      "autre-id",
      "nouveau-mot-de-passe"
    )
  })

  test("ValidationError sous 8 caractères ou sans mot de passe : rien n'est écrit", async () => {
    await expect(
      AccountsServicesImpl.changeMyPassword({ newPassword: "1234567" })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      AccountsServicesImpl.changeMyPassword({} as typeof dto)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.updatePassword).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session : sans session, pas de nouveau mot de passe", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(
      AccountsServicesImpl.changeMyPassword(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.updatePassword).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError pour un compte suspendu ou archivé qui a encore une session", async () => {
    read.hasActiveSuspension.mockResolvedValue(true)
    await expect(
      AccountsServicesImpl.changeMyPassword(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)

    read.hasActiveSuspension.mockResolvedValue(false)
    read.findCurrentSession.mockResolvedValue(
      session({ archivedAt: new Date() })
    )
    await expect(
      AccountsServicesImpl.changeMyPassword(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.updatePassword).not.toHaveBeenCalled()
  })

  test("une panne du repository remonte", async () => {
    write.updatePassword.mockRejectedValue(new Error("boom"))
    await expect(AccountsServicesImpl.changeMyPassword(dto)).rejects.toThrow(
      "boom"
    )
  })
})

describe("signOutEverywhere", () => {
  test("UnauthenticatedError sans session : rien n'est révoqué", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(
      AccountsServicesImpl.signOutEverywhere()
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.revokeAllSessions).not.toHaveBeenCalled()
  })

  test("révoque toutes les sessions du compte connecté", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    await AccountsServicesImpl.signOutEverywhere()
    expect(write.revokeAllSessions).toHaveBeenCalledTimes(1)
  })
})

describe("deleteMyAccount", () => {
  const dto = { currentPassword: "secret-123" }

  beforeEach(() => {
    read.findCurrentSession.mockResolvedValue(session())
    read.verifyCurrentPassword.mockResolvedValue(true)
  })

  test("ValidationError sans mot de passe : rien n'est supprimé", async () => {
    await expect(
      AccountsServicesImpl.deleteMyAccount({ currentPassword: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteAccount).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(
      AccountsServicesImpl.deleteMyAccount(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.deleteAccount).not.toHaveBeenCalled()
  })

  test("InvalidPasswordError si le mot de passe est faux : rien n'est supprimé", async () => {
    read.verifyCurrentPassword.mockResolvedValue(false)
    await expect(
      AccountsServicesImpl.deleteMyAccount(dto)
    ).rejects.toBeInstanceOf(InvalidPasswordError)
    expect(write.deleteAccount).not.toHaveBeenCalled()
  })

  test("supprime le compte connecté, jamais un autre, après contrôle du mot de passe", async () => {
    await AccountsServicesImpl.deleteMyAccount(dto)
    expect(read.verifyCurrentPassword).toHaveBeenCalledWith("secret-123")
    expect(write.deleteAccount).toHaveBeenCalledTimes(1)
    expect(write.deleteAccount).toHaveBeenCalledWith("user-id")
  })

  test("le dernier Admin ne peut pas supprimer son compte, sans même vérifier le mot de passe", async () => {
    roles.getById.mockResolvedValue(admin)
    read.countByRoleId.mockResolvedValue(1)
    await expect(
      AccountsServicesImpl.deleteMyAccount(dto)
    ).rejects.toBeInstanceOf(Conflict)
    expect(read.countByRoleId).toHaveBeenCalledWith("admin")
    expect(read.verifyCurrentPassword).not.toHaveBeenCalled()
    expect(write.deleteAccount).not.toHaveBeenCalled()
  })

  test("un Admin peut supprimer son compte s'il en reste un autre", async () => {
    roles.getById.mockResolvedValue(admin)
    read.countByRoleId.mockResolvedValue(2)
    await AccountsServicesImpl.deleteMyAccount(dto)
    expect(write.deleteAccount).toHaveBeenCalledWith("user-id")
  })

  test("un rôle ordinaire n'est pas soumis à la règle du dernier Admin", async () => {
    read.countByRoleId.mockResolvedValue(1)
    await AccountsServicesImpl.deleteMyAccount(dto)
    expect(read.countByRoleId).not.toHaveBeenCalled()
    expect(write.deleteAccount).toHaveBeenCalled()
  })
})

describe("syncMyAccountName", () => {
  test("UnauthenticatedError sans session : rien n'est écrit", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(
      AccountsServicesImpl.syncMyAccountName({
        firstName: "Wes",
        lastName: "D",
      })
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.updateName).not.toHaveBeenCalled()
  })

  test("écrit « prénom nom » sur le compte connecté, jamais sur un autre", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    await AccountsServicesImpl.syncMyAccountName({
      firstName: "Wes",
      lastName: "Dominic-Smith",
    })
    expect(write.updateName).toHaveBeenCalledTimes(1)
    expect(write.updateName).toHaveBeenCalledWith(
      "user-id",
      "Wes Dominic-Smith"
    )
  })

  test("un nom de famille vide ne laisse pas d'espace à la fin", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    await AccountsServicesImpl.syncMyAccountName({
      firstName: "Admin",
      lastName: "",
    })
    expect(write.updateName).toHaveBeenCalledWith("user-id", "Admin")
  })
})

describe("collections", () => {
  const row = {
    account: {
      id: "user-2",
      email: "owen.carter@dynasty8.us",
      createdAt: new Date("2026-10-01T08:00:00Z"),
    },
    employee: { id: "employee-2", firstName: "Owen", lastName: "Carter" },
    role: { id: "agent", name: "Agent", level: 4, kind: "custom" as const },
    photoKey: null as string | null,
    suspended: true,
    lastSignInAt: new Date("2026-10-20T18:30:00Z"),
  }

  test("exige account:read : sans lui, rien n'est lu", async () => {
    roles.getById.mockResolvedValue({ ...manager, permissions: [] })
    read.findCurrentSession.mockResolvedValue(session())
    await expect(AccountsServicesImpl.collections()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(AccountsServicesImpl.collections()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("ValidationError : statut, tri ou taille de page invalides ; rien n'est lu", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    for (const query of [
      { status: "archived" },
      { orderBy: "password" },
      { pageSize: "1000" },
    ]) {
      await expect(
        AccountsServicesImpl.collections(query as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("valide la query (défauts, texte de query string), puis rend la page : l'identité de la fiche, le reste du compte", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findPage.mockResolvedValue({ rows: [row], total: 31 })

    const page = await AccountsServicesImpl.collections({
      page: "2",
      pageSize: "15",
      status: "suspended",
      roleIds: "agent,manager",
    } as never)

    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pageSize: 15,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
        status: "suspended",
        roleIds: ["agent", "manager"],
      })
    )
    expect(page).toEqual({
      items: [
        {
          id: "user-2",
          employeeId: "employee-2",
          firstName: "Owen",
          lastName: "Carter",
          photoUrl: null,
          email: "owen.carter@dynasty8.us",
          role: row.role,
          suspended: true,
          lastSignInAt: row.lastSignInAt,
          createdAt: row.account.createdAt,
        },
      ],
      total: 31,
      page: 2,
      pageSize: 15,
      pageCount: 3,
    })
  })

  // La photo de la fiche (`photoId` renseigné) : l'adresse stable du fichier, servie sous session. Sans photo,
  // `null` et la liste affiche les initiales. `user.image` n'entre pas en jeu.
  test("la photo de la fiche : l'adresse stable du fichier (pas une URL signée), null sans photo", async () => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findPage.mockResolvedValue({
      rows: [
        { ...row, photoKey: "photos/employees/1760875200000.jpg" },
        {
          ...row,
          account: { ...row.account, id: "user-3" },
          photoKey: null,
        },
      ],
      total: 2,
    })

    const { items } = await AccountsServicesImpl.collections()

    expect(items[0].photoUrl).toBe(
      "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"
    )
    expect(items[1].photoUrl).toBeNull()
  })
})

// Le journal d'audit (`decisions/historique-des-actions.md`) : chaque action du titulaire sur son propre compte laisse une ligne, après
// l'écriture ; un refus ou un échec n'en laisse aucune. Le titulaire est l'auteur et la cible, sans libellé ; jamais d'adresse e-mail
// ni de mot de passe dans le journal.
describe("journal d'audit", () => {
  const EMPLOYEE = {
    id: "employee-1",
    firstName: "Dominic",
    lastName: "Weston",
  }
  const event = (action: string) => ({
    authorId: "employee-1",
    action,
    targetId: "user-id",
    targetLabel: null,
  })

  beforeEach(() => {
    read.findCurrentSession.mockResolvedValue(session())
    read.findEmployeeByUserId.mockResolvedValue(EMPLOYEE)
    read.verifyCurrentPassword.mockResolvedValue(true)
    read.existsByEmail.mockResolvedValue(false)
  })

  describe("changeEmail", () => {
    const dto = {
      newEmail: "Nouvelle@Dynasty8.us",
      currentPassword: "secret-123",
    }

    test("écrit account.email-changed, une fois l'adresse changée, sans aucune adresse dans la ligne", async () => {
      await AccountsServicesImpl.changeEmail(dto)
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith(event("account.email-changed"))
      expect(write.updateEmail.mock.invocationCallOrder[0]).toBeLessThan(
        audit.record.mock.invocationCallOrder[0]
      )
      const written = JSON.stringify(audit.record.mock.calls)
      expect(written).not.toContain("nouvelle@")
      expect(written).not.toContain("dominic.weston@")
      expect(written).not.toContain("secret-123")
    })

    test("rien n'est écrit si le mot de passe est faux, l'adresse prise ou inchangée", async () => {
      read.verifyCurrentPassword.mockResolvedValue(false)
      await expect(
        AccountsServicesImpl.changeEmail(dto)
      ).rejects.toBeInstanceOf(InvalidPasswordError)
      read.verifyCurrentPassword.mockResolvedValue(true)
      read.existsByEmail.mockResolvedValue(true)
      await expect(
        AccountsServicesImpl.changeEmail(dto)
      ).rejects.toBeInstanceOf(Conflict)
      await expect(
        AccountsServicesImpl.changeEmail({
          ...dto,
          newEmail: "dominic.weston@dynasty8.us",
        })
      ).rejects.toBeInstanceOf(Conflict)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("changeMyPassword", () => {
    test("écrit account.password-changed, sans le mot de passe", async () => {
      await AccountsServicesImpl.changeMyPassword({
        newPassword: "nouveau-secret-42",
      })
      expect(audit.record).toHaveBeenCalledWith(
        event("account.password-changed")
      )
      expect(JSON.stringify(audit.record.mock.calls)).not.toContain(
        "nouveau-secret-42"
      )
    })

    test("un mot de passe refusé n'écrit rien", async () => {
      await expect(
        AccountsServicesImpl.changeMyPassword({ newPassword: "court" })
      ).rejects.toBeInstanceOf(ValidationError)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  test("signOutEverywhere écrit account.sessions-revoked, une fois les sessions fermées", async () => {
    await AccountsServicesImpl.signOutEverywhere()
    expect(audit.record).toHaveBeenCalledWith(event("account.sessions-revoked"))
    expect(write.revokeAllSessions.mock.invocationCallOrder[0]).toBeLessThan(
      audit.record.mock.invocationCallOrder[0]
    )
  })

  describe("deleteMyAccount", () => {
    const dto = { currentPassword: "secret-123" }

    test("écrit account.deleted avec la fiche du titulaire comme auteur, une fois le compte supprimé", async () => {
      await AccountsServicesImpl.deleteMyAccount(dto)
      expect(audit.record).toHaveBeenCalledWith(event("account.deleted"))
      expect(write.deleteAccount.mock.invocationCallOrder[0]).toBeLessThan(
        audit.record.mock.invocationCallOrder[0]
      )
    })

    test("le dernier Admin ou un mot de passe faux : rien n'est écrit", async () => {
      roles.getById.mockResolvedValue(admin)
      read.countByRoleId.mockResolvedValue(1)
      await expect(
        AccountsServicesImpl.deleteMyAccount(dto)
      ).rejects.toBeInstanceOf(Conflict)

      roles.getById.mockResolvedValue(manager)
      read.verifyCurrentPassword.mockResolvedValue(false)
      await expect(
        AccountsServicesImpl.deleteMyAccount(dto)
      ).rejects.toBeInstanceOf(InvalidPasswordError)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("recordSignIn", () => {
    test("écrit account.sign-in : la fiche du compte est l'auteur, le compte la cible, sans appareil ni adresse IP", async () => {
      await AccountsServicesImpl.recordSignIn("user-id")
      expect(read.findEmployeeByUserId).toHaveBeenCalledWith("user-id")
      expect(audit.record).toHaveBeenCalledWith(event("account.sign-in"))
    })

    test("un compte sans fiche écrit quand même, sans auteur", async () => {
      read.findEmployeeByUserId.mockResolvedValue(null)
      await AccountsServicesImpl.recordSignIn("user-id")
      expect(audit.record).toHaveBeenCalledWith({
        ...event("account.sign-in"),
        authorId: null,
      })
    })

    test("ne lève jamais : une connexion n'échoue pas parce que le journal n'a pas pu s'écrire", async () => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined)
      read.findEmployeeByUserId.mockRejectedValue(
        new Error("base indisponible")
      )
      await expect(
        AccountsServicesImpl.recordSignIn("user-id")
      ).resolves.toBeUndefined()
      expect(consoleError).toHaveBeenCalled()
      consoleError.mockRestore()
    })
  })
})
