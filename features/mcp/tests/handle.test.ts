// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { RolesSqlInfer, UserSqlInfer } from "@/db/schemas"
import { AccountsReadRepositoriesImpl } from "@/features/accounts/repositories/read"
import { RolesReadRepositoriesImpl } from "@/features/roles/repositories/read"
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors"

import { McpServicesImpl } from "../services"

// Les vrais services des comptes et des rôles : seuls la base et le transport MCP sont simulés, pour que la règle
// « le rôle système a tous les droits sans ligne en base » soit celle de l'application.
const serve = vi.hoisted(() => vi.fn())
vi.mock("@modelcontextprotocol/server", () => ({
  createMcpHandler: () => ({ fetch: serve }),
  McpServer: vi.fn(),
}))
vi.mock("../tools", () => ({ registerTools: vi.fn() }))
vi.mock("../repositories/read", () => ({ McpReadRepositoriesImpl: {} }))
vi.mock("../repositories/write", () => ({ McpWriteRepositoriesImpl: {} }))
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { record: vi.fn() },
}))
vi.mock("@/features/accounts/repositories/read", () => ({
  AccountsReadRepositoriesImpl: {
    findUserById: vi.fn(),
    findCurrentSession: vi.fn(),
    findEmployeeByUserId: vi.fn(),
    hasActiveSuspension: vi.fn(),
  },
}))
vi.mock("@/features/accounts/repositories/write", () => ({
  AccountsWriteRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: { findById: vi.fn(), findPermissions: vi.fn() },
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))

const accounts = vi.mocked(AccountsReadRepositoriesImpl)
const roles = vi.mocked(RolesReadRepositoriesImpl)

const request = new Request("https://dynasty8.test/api/mcp", { method: "POST" })
const response = new Response("{}")

function account(overrides: Partial<UserSqlInfer> = {}) {
  return {
    id: "user-1",
    name: "Leon Bad",
    email: "leon.bad@dynasty8.us",
    roleId: "role-1",
    archivedAt: null,
    ...overrides,
  } as Awaited<ReturnType<typeof accounts.findUserById>>
}

// Le rôle du compte, avec les lignes que la base garde pour lui.
function withRole(kind: RolesSqlInfer["kind"], permissions: string[]) {
  roles.findById.mockResolvedValue({
    id: "role-1",
    name: "Rôle",
    level: kind === "system" ? 0 : 3,
    kind,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  })
  roles.findPermissions.mockResolvedValue(permissions)
}

const call = () => McpServicesImpl.handle(request, { sub: "user-1" })

beforeEach(() => {
  vi.resetAllMocks()
  serve.mockResolvedValue(response)
  accounts.findUserById.mockResolvedValue(account())
  accounts.findEmployeeByUserId.mockResolvedValue(null)
  accounts.hasActiveSuspension.mockResolvedValue(false)
  withRole("default", ["client:read"])
})

describe("handle : l'accès au serveur MCP", () => {
  test("le rôle système passe sans aucune ligne de permission en base", async () => {
    withRole("system", [])
    await expect(call()).resolves.toBe(response)
    expect(serve).toHaveBeenCalledWith(request)
    expect(roles.findPermissions).not.toHaveBeenCalled()
  })

  test.each(["default", "custom"] as const)(
    "un rôle %s sans mcp:read est refusé, quels que soient ses autres droits",
    async (kind) => {
      withRole(kind, ["client:read", "transaction:read"])
      await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
      expect(serve).not.toHaveBeenCalled()
    }
  )

  test.each(["mcp:read", "mcp:*"])(
    "un rôle avec %s passe",
    async (permission) => {
      withRole("custom", [permission])
      await expect(call()).resolves.toBe(response)
    }
  )

  test("le droit est revérifié à chaque requête : retiré, le même jeton ne sert plus", async () => {
    withRole("custom", ["mcp:read"])
    await expect(call()).resolves.toBe(response)
    withRole("custom", [])
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    expect(serve).toHaveBeenCalledTimes(1)
  })

  test("un compte sans rôle est refusé", async () => {
    accounts.findUserById.mockResolvedValue(account({ roleId: null }))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    expect(serve).not.toHaveBeenCalled()
  })

  test("un compte archivé ou suspendu est refusé, rôle système compris", async () => {
    withRole("system", [])
    accounts.findUserById.mockResolvedValue(account({ archivedAt: new Date() }))
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)

    accounts.findUserById.mockResolvedValue(account())
    accounts.hasActiveSuspension.mockResolvedValue(true)
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(serve).not.toHaveBeenCalled()
  })

  test("un jeton sans compte (`sub`) ne retombe jamais sur le cookie de session", async () => {
    await expect(McpServicesImpl.handle(request, {})).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
    expect(accounts.findCurrentSession).not.toHaveBeenCalled()
    expect(serve).not.toHaveBeenCalled()
  })
})
