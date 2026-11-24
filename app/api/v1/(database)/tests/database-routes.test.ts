// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, Conflict } from "@/core/http/http-errors"
import { DatabaseServicesImpl } from "@/features/database/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
} from "@/lib/errors"

import { GET } from "../database/route"
import { POST } from "../database/truncate/route"

vi.mock("@/features/database/services", () => ({
  DatabaseServicesImpl: { describe: vi.fn(), clear: vi.fn() },
}))

const database = vi.mocked(DatabaseServicesImpl)

function request(content: unknown = { confirm: "dynasty_immo_db" }) {
  return new NextRequest("http://localhost/api/v1/database/truncate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(content),
  })
}

const result = {
  database: "dynasty_immo_db",
  truncated: ["audit_logs", "clients"],
  kept: { accounts: 2, employees: 2 },
  removed: { accounts: 16, employees: 49, medias: 120 },
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /database", () => {
  test("200 : la base connectée et le sort des comptes", async () => {
    const info = {
      name: "dynasty_immo_db",
      systemAccounts: 2,
      otherAccounts: 16,
    }
    database.describe.mockResolvedValue(info)

    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(info)
  })

  test("sans le droit : 403", async () => {
    database.describe.mockRejectedValue(new ForbiddenError("database:read"))

    const response = await GET()

    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })
})

describe("POST /database/truncate", () => {
  test("200 et le détail du vidage ; le corps est relayé tel quel au service", async () => {
    database.clear.mockResolvedValue(result)

    const response = await POST(request())

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
    expect(database.clear).toHaveBeenCalledWith({ confirm: "dynasty_immo_db" })
  })

  test("sans session : 401", async () => {
    database.clear.mockRejectedValue(new UnauthenticatedError())

    const response = await POST(request())

    expect(response.status).toBe(401)
    expect((await response.json()).reason).toBe(ERROR_REASON.unauthenticated)
  })

  test("sans le droit : 403", async () => {
    database.clear.mockRejectedValue(new ForbiddenError("database:truncate"))

    const response = await POST(request())

    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })

  test("une confirmation incorrecte : 400 et son message (il dit quelle base est connectée)", async () => {
    database.clear.mockRejectedValue(
      new BadRequest(
        "Confirmation incorrecte : la base connectée s'appelle « x »."
      )
    )

    const response = await POST(request({ confirm: "autre" }))

    expect(response.status).toBe(400)
    expect((await response.json()).message).toContain("« x »")
  })

  test("aucun compte système : 409", async () => {
    database.clear.mockRejectedValue(new Conflict("Aucun compte système."))

    expect((await POST(request())).status).toBe(409)
  })

  test("un corps qui n'est pas un objet JSON : 400, le service n'est pas appelé", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/v1/database/truncate", {
        method: "POST",
        body: "pas du json",
      })
    )

    expect(response.status).toBe(400)
    expect(database.clear).not.toHaveBeenCalled()
  })
})
