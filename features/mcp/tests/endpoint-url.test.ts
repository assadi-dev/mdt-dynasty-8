// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"

import { McpReadRepositoriesImpl } from "../repositories/read"
import { McpServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn(), runAsUser: vi.fn() },
}))
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { record: vi.fn() },
}))
// Les repositories et les outils touchent `@/db` et `lib/auth` : on les isole.
vi.mock("../repositories/read", () => ({
  McpReadRepositoriesImpl: { findPublicClient: vi.fn(), resourceUrl: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  McpWriteRepositoriesImpl: { signAccessToken: vi.fn() },
}))
vi.mock("../tools", () => ({ registerTools: vi.fn() }))

const read = vi.mocked(McpReadRepositoriesImpl)
const accounts = vi.mocked(AccountsServicesImpl)

beforeEach(() => {
  vi.resetAllMocks()
  read.resourceUrl.mockReturnValue("https://dynasty8.test/api/mcp")
})

describe("endpointUrl", () => {
  test("rend l'adresse du serveur MCP que lit le repository (celle de l'audience des jetons)", () => {
    expect(McpServicesImpl.endpointUrl()).toBe("https://dynasty8.test/api/mcp")
  })

  test("est publique : aucune session n'est demandée", () => {
    McpServicesImpl.endpointUrl()
    expect(accounts.requireUser).not.toHaveBeenCalled()
  })
})
