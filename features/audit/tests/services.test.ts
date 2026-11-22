// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { AuditServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
// Le journal s'écrit par `repositories/write`, qui ouvre la base : ces tests ne lisent que le mock des activités.
vi.mock("../repositories/read", () => ({
  AuditReadRepositoriesImpl: { findPage: vi.fn(), findById: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  AuditWriteRepositoriesImpl: { createMany: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requireUser.mockResolvedValue({} as never)
})

describe("listMyActivities", () => {
  test("sans filtre : 30 jours, première page", async () => {
    const page = await AuditServicesImpl.listMyActivities()
    expect(page.items.length).toBeGreaterThan(0)
    expect(page.total).toBeGreaterThan(0)
  })

  test("ValidationError pour un filtre invalide, avant toute lecture", async () => {
    await expect(
      AuditServicesImpl.listMyActivities({ period: "1y" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(accounts.requireUser).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(AuditServicesImpl.listMyActivities()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })
})

describe("getMyActivitySummary", () => {
  test("renvoie les indicateurs de la période", async () => {
    const summary = await AuditServicesImpl.getMyActivitySummary({
      period: "7d",
    })
    expect(summary.period).toBe("7d")
    expect(summary.kpis).toHaveLength(4)
  })

  test("ValidationError pour une période inconnue", async () => {
    await expect(
      AuditServicesImpl.getMyActivitySummary({ period: "x" as never })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(
      AuditServicesImpl.getMyActivitySummary()
    ).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})
