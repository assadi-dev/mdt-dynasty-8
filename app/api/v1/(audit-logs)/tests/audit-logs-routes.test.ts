// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { AuditServicesImpl } from "@/features/audit/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"
import { z } from "zod"

import { GET as GET_ONE } from "../audit-log/[id]/route"
import { GET } from "../audit-logs/route"

vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { collections: vi.fn(), getById: vi.fn() },
}))

const audit = vi.mocked(AuditServicesImpl)

const request = (path: string) =>
  new NextRequest(`http://localhost/api/v1/${path}`)

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /audit-logs", () => {
  test("relaie la query string telle quelle au service et rend sa page", async () => {
    const page = { items: [], total: 0, page: 1, pageSize: 25, pageCount: 0 }
    audit.collections.mockResolvedValue(page)
    const response = await GET(
      request(
        "audit-logs?page=2&search=eclipse&from=2026-11-16&to=2026-11-20&authorIds=a,b&categories=sale&restorable=true"
      )
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(page)
    expect(audit.collections).toHaveBeenCalledWith({
      page: "2",
      search: "eclipse",
      from: "2026-11-16",
      to: "2026-11-20",
      authorIds: "a,b",
      categories: "sale",
      restorable: "true",
    })
  })

  test("403 sans la permission, 400 sur une query invalide", async () => {
    audit.collections.mockRejectedValue(
      new ForbiddenError("audit-log:read-all")
    )
    const forbidden = await GET(request("audit-logs"))
    expect(forbidden.status).toBe(403)
    expect(await forbidden.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })

    const invalid = z.object({ page: z.number() }).safeParse({ page: "x" })
    audit.collections.mockRejectedValue(
      new ValidationError(invalid.error as z.ZodError)
    )
    expect((await GET(request("audit-logs?page=x"))).status).toBe(400)
  })
})

describe("GET /audit-log/[id]", () => {
  test("rend le détail de la ligne", async () => {
    const detail = { id: "log-1", title: "Client modifié" }
    audit.getById.mockResolvedValue(detail as never)
    const response = await GET_ONE(request("audit-log/log-1"), ctx("log-1"))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(detail)
    expect(audit.getById).toHaveBeenCalledWith("log-1")
  })

  test("404 pour une ligne inconnue, 403 sans la permission", async () => {
    audit.getById.mockRejectedValue(
      new NotFound("Ligne du journal introuvable.")
    )
    expect((await GET_ONE(request("audit-log/x"), ctx("x"))).status).toBe(404)

    audit.getById.mockRejectedValue(new ForbiddenError("audit-log:read-all"))
    expect((await GET_ONE(request("audit-log/x"), ctx("x"))).status).toBe(403)
  })
})
