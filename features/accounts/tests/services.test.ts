// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict } from "@/core/http/http-errors"
import type { Role } from "@/features/roles/dto/schema"
import { RolesServicesImpl } from "@/features/roles/services"
import {
  ForbiddenError,
  PasswordChangeRequiredError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { AuthSessionPayload } from "../entities/type"
import { AccountsReadRepositoriesImpl } from "../repositories/read"
import { AccountsWriteRepositoriesImpl } from "../repositories/write"
import { AccountsServicesImpl } from "../services"

vi.mock("../repositories/read", () => ({
  AccountsReadRepositoriesImpl: {
    findCurrentSession: vi.fn(),
    countByRoleId: vi.fn(),
    existsWithSystemRole: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  AccountsWriteRepositoriesImpl: { createWithPassword: vi.fn() },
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

const manager: Role = {
  id: "manager",
  name: "Manager",
  rank: 3,
  kind: "custom",
  permissions: ["account:read", "account:block"],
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
      banned: false,
      banReason: null,
      banExpires: null,
      mustChangePassword: false,
      archivedAt: null,
      ...user,
    } as AuthSessionPayload["user"],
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

  test("null pour un compte bloqué non échu ou archivé", async () => {
    read.findCurrentSession.mockResolvedValue(
      session({ banned: true, banExpires: new Date(Date.now() + 60_000) })
    )
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()

    read.findCurrentSession.mockResolvedValue(session({ banned: true }))
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()

    read.findCurrentSession.mockResolvedValue(
      session({ archivedAt: new Date() })
    )
    expect(await AccountsServicesImpl.getCurrentUser()).toBeNull()
  })

  test("renvoie l'utilisateur avec son rôle et ses permissions", async () => {
    read.findCurrentSession.mockResolvedValue(
      session({ banned: true, banExpires: new Date(Date.now() - 60_000) })
    )
    const user = await AccountsServicesImpl.getCurrentUser()
    expect(user).toMatchObject({ id: "user-id", role: manager })
  })
})

describe("requireUser / requirePermission", () => {
  test("UnauthenticatedError sans session", async () => {
    read.findCurrentSession.mockResolvedValue(null)
    await expect(AccountsServicesImpl.requireUser()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("PasswordChangeRequiredError si le changement est forcé", async () => {
    read.findCurrentSession.mockResolvedValue(
      session({ mustChangePassword: true })
    )
    await expect(
      AccountsServicesImpl.requirePermission("account:read")
    ).rejects.toBeInstanceOf(PasswordChangeRequiredError)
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
    const user = await AccountsServicesImpl.requirePermission("account:block")
    expect(user.id).toBe("user-id")
  })
})

describe("bootstrapAdmin", () => {
  const admin: Role = {
    id: "admin",
    name: "Admin",
    rank: 1,
    kind: "system",
    permissions: [],
  }

  beforeEach(() => {
    roles.seedDefaults.mockResolvedValue({ admin, patron: admin })
  })

  test("refuse s'il existe déjà un Admin", async () => {
    read.countByRoleId.mockResolvedValue(1)
    await expect(
      AccountsServicesImpl.bootstrapAdmin({
        name: "Admin",
        email: "admin@dynasty8.us",
      })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.createWithPassword).not.toHaveBeenCalled()
  })

  test("ValidationError pour une entrée invalide", async () => {
    await expect(
      AccountsServicesImpl.bootstrapAdmin({
        name: "Admin",
        email: "admin@gmail.com",
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.createWithPassword).not.toHaveBeenCalled()
  })

  test("sans mot de passe : temporaire généré et changement forcé", async () => {
    read.countByRoleId.mockResolvedValue(0)
    const result = await AccountsServicesImpl.bootstrapAdmin({
      name: "Admin",
      email: "admin@dynasty8.us",
    })
    expect(result.temporaryPassword).toMatch(/^[A-Za-z0-9]{20}$/)
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.objectContaining({ roleId: "admin", mustChangePassword: true }),
      result.temporaryPassword
    )
  })

  test("avec mot de passe : pas de changement forcé", async () => {
    read.countByRoleId.mockResolvedValue(0)
    const result = await AccountsServicesImpl.bootstrapAdmin({
      name: "Admin",
      email: "admin@dynasty8.us",
      password: "Un-Mot-De-Passe-Long",
    })
    expect(result.temporaryPassword).toBeNull()
    expect(write.createWithPassword).toHaveBeenCalledWith(
      expect.objectContaining({ mustChangePassword: false }),
      "Un-Mot-De-Passe-Long"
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
