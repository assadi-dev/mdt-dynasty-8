// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsReadRepositoriesImpl } from "@/features/accounts/repositories/read"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesReadRepositoriesImpl } from "@/features/roles/repositories/read"
import { ForbiddenError } from "@/lib/errors"

import type { McpWriteAccess } from "../entities/type"
import { McpServicesImpl } from "../services"

// La porte que `services.ts` donne aux outils d'écriture, avec les vrais services des comptes et des rôles : seuls la
// base et le transport MCP sont simulés.
const captured = vi.hoisted(() => ({
  build: undefined as undefined | (() => unknown),
  access: undefined as undefined | (() => Promise<unknown>),
}))
vi.mock("@modelcontextprotocol/server", () => ({
  createMcpHandler: (build: () => unknown) => {
    captured.build = build
    return { fetch: vi.fn() }
  },
  McpServer: class {},
}))
vi.mock("../tools", () => ({
  registerTools: (_server: unknown, access: McpWriteAccess) => {
    captured.access = access
  },
}))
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

function withRole(kind: "system" | "custom", permissions: string[]) {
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

// L'appel que fait un outil d'écriture, au nom du compte du jeton.
function callWriteAccess() {
  expect(McpServicesImpl).toBeDefined()
  captured.build?.()
  return AccountsServicesImpl.runAsUser("user-1", async () =>
    captured.access?.()
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.findUserById.mockResolvedValue({
    id: "user-1",
    name: "Leon Bad",
    email: "leon.bad@dynasty8.us",
    roleId: "role-1",
    archivedAt: null,
  } as Awaited<ReturnType<typeof accounts.findUserById>>)
  accounts.findEmployeeByUserId.mockResolvedValue(null)
  accounts.hasActiveSuspension.mockResolvedValue(false)
})

describe("la porte des outils d'écriture", () => {
  test.each(["mcp:write", "mcp:*"])("%s l'ouvre", async (permission) => {
    withRole("custom", [permission])
    await expect(callWriteAccess()).resolves.toBeDefined()
  })

  test("le rôle système l'a sans ligne en base", async () => {
    withRole("system", [])
    await expect(callWriteAccess()).resolves.toBeDefined()
  })

  test("mcp:read et transaction:update ne suffisent pas", async () => {
    withRole("custom", ["mcp:read", "transaction:update"])
    await expect(callWriteAccess()).rejects.toBeInstanceOf(ForbiddenError)
  })
})
