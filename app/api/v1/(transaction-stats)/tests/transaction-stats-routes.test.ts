// @vitest-environment node
import { after } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
} from "@/lib/errors"

import { POST } from "../transaction-stats/populate/route"

// `after` ne s'appelle que dans une requête réelle : on le remplace par un espion.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: vi.fn(),
}))
vi.mock("@/features/transaction-stats/services", () => ({
  TransactionStatsServicesImpl: { populateInBackground: vi.fn() },
}))

const stats = vi.mocked(TransactionStatsServicesImpl)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /transaction-stats/populate", () => {
  test("répond 202 tout de suite et confie le travail à `after`", async () => {
    stats.populateInBackground.mockResolvedValue({
      status: "accepted",
      acceptedAt: new Date("2026-11-01T10:00:00Z"),
    })

    const response = await POST()

    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({
      status: "accepted",
      acceptedAt: "2026-11-01T10:00:00.000Z",
    })
    expect(stats.populateInBackground).toHaveBeenCalledWith(after)
  })

  test("sans le droit : 403 et sa reason", async () => {
    stats.populateInBackground.mockRejectedValue(
      new ForbiddenError("transaction-stats:populate")
    )

    const response = await POST()

    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("sans session : 401", async () => {
    stats.populateInBackground.mockRejectedValue(new UnauthenticatedError())

    expect((await POST()).status).toBe(401)
  })
})
