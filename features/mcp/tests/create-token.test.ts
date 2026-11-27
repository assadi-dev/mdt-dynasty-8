// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { McpTokenHours } from "../dto/schema"
import { McpWriteRepositoriesImpl } from "../repositories/write"
import { McpServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn(), runAsUser: vi.fn() },
}))
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { record: vi.fn() },
}))
// Les repositories et les outils touchent `@/db` et `lib/auth` : on les isole.
vi.mock("../repositories/read", () => ({
  McpReadRepositoriesImpl: { findPublicClient: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  McpWriteRepositoriesImpl: { signAccessToken: vi.fn() },
}))
vi.mock("../tools", () => ({ registerTools: vi.fn() }))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const write = vi.mocked(McpWriteRepositoriesImpl)

const EXPIRES_AT = new Date("2026-11-24T20:00:00.000Z")
const SECRET = "eyJ.secret-token.signature"

function currentUser(overrides: { employeeId?: string | null } = {}) {
  return {
    id: "user-id",
    name: "Dominic Weston",
    email: "dominic.weston@dynasty8.us",
    employeeId: "employee-id",
    role: null,
    ...overrides,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue(currentUser())
  write.signAccessToken.mockResolvedValue({
    token: SECRET,
    expiresAt: EXPIRES_AT,
    resource: "https://dynasty8.test/api/mcp",
  })
})

describe("createToken", () => {
  test("signe un jeton de 8 h au nom de l'employé connecté quand aucune durée n'est donnée", async () => {
    const result = await McpServicesImpl.createToken()
    expect(write.signAccessToken).toHaveBeenCalledWith("user-id", 8)
    expect(result).toEqual({
      token: SECRET,
      expiresAt: EXPIRES_AT,
      url: "https://dynasty8.test/api/mcp",
    })
  })

  // 1 h, 8 h, 24 h, 30 jours, 6 mois (180 jours), 12 mois (365 jours) et « jamais » (10 ans).
  test.each([1, 8, 24, 720, 4320, 8760, 87600])(
    "accepte une durée de %i h",
    async (hours) => {
      await McpServicesImpl.createToken({ hours: hours as McpTokenHours })
      expect(write.signAccessToken).toHaveBeenCalledWith("user-id", hours)
    }
  )

  test.each([0, 2, 48, 168, 8.5, -1, 87601, "8", null])(
    "refuse la durée %j sans rien signer ni écrire",
    async (hours) => {
      await expect(
        McpServicesImpl.createToken({
          hours: hours as unknown as 8,
        })
      ).rejects.toBeInstanceOf(ValidationError)
      expect(write.signAccessToken).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
    }
  )

  test("sans session : UnauthenticatedError, rien n'est signé ni écrit, même avec une durée invalide", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(
      McpServicesImpl.createToken({ hours: 2 as unknown as 8 })
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.signAccessToken).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("sans mcp:read : ForbiddenError, rien n'est signé ni écrit", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError("mcp:read"))
    await expect(McpServicesImpl.createToken()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith("mcp:read")
    expect(write.signAccessToken).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("écrit account.mcp-token-created, avec l'employé pour auteur, sans le jeton ni la durée", async () => {
    await McpServicesImpl.createToken({ hours: 24 })
    expect(audit.record).toHaveBeenCalledTimes(1)
    const event = audit.record.mock.calls[0][0]
    expect(event).toEqual({
      authorId: "employee-id",
      action: "account.mcp-token-created",
      targetId: "user-id",
      targetLabel: null,
    })
    const written = JSON.stringify(event)
    expect(written).not.toContain(SECRET)
    expect(written).not.toContain("24")
  })

  test("un compte sans fiche employé écrit la ligne sans auteur", async () => {
    accounts.requirePermission.mockResolvedValue(
      currentUser({ employeeId: null })
    )
    await McpServicesImpl.createToken()
    expect(audit.record.mock.calls[0][0]).toMatchObject({ authorId: null })
  })

  test("une signature qui échoue ne laisse aucune ligne dans le journal", async () => {
    write.signAccessToken.mockRejectedValue(
      new Error("clé de signature absente")
    )
    await expect(McpServicesImpl.createToken()).rejects.toThrow(
      "clé de signature absente"
    )
    expect(audit.record).not.toHaveBeenCalled()
  })
})
