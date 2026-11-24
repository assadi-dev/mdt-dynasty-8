// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { McpServicesImpl } from "@/features/mcp/services"
import {
  ERROR_REASON,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { z } from "zod"

import { POST } from "../mcp-token/route"

vi.mock("@/features/mcp/services", () => ({
  McpServicesImpl: { createToken: vi.fn() },
}))

const mcp = vi.mocked(McpServicesImpl)

const post = (body: unknown) =>
  new NextRequest("http://localhost/api/v1/mcp-token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /mcp-token", () => {
  test("passe le corps au service et rend 201 avec le jeton, sans le mettre en cache", async () => {
    const expiresAt = new Date("2026-11-24T20:00:00.000Z")
    mcp.createToken.mockResolvedValue({
      token: "eyJ.jeton.signature",
      expiresAt,
      url: "https://dynasty8.test/api/mcp",
    })

    const response = await POST(post({ hours: 24 }))

    expect(mcp.createToken).toHaveBeenCalledWith({ hours: 24 })
    expect(response.status).toBe(201)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.json()).toEqual({
      token: "eyJ.jeton.signature",
      expiresAt: expiresAt.toISOString(),
      url: "https://dynasty8.test/api/mcp",
    })
  })

  test("sans session : 401, et le corps n'embarque aucun jeton", async () => {
    mcp.createToken.mockRejectedValue(new UnauthenticatedError())
    const response = await POST(post({}))
    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body.reason).toBe(ERROR_REASON.unauthenticated)
    expect(JSON.stringify(body)).not.toContain("token")
  })

  test("une durée refusée par le service : 400 avec le message du champ", async () => {
    const result = z.literal([1, 8, 24], "Choisissez une durée.").safeParse(2)
    if (result.success) throw new Error("la durée 2 devait être refusée")
    mcp.createToken.mockRejectedValue(new ValidationError(result.error))
    const response = await POST(post({ hours: 2 }))
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON : 400, le service n'est pas appelé", async () => {
    const response = await POST(post([1, 2]))
    expect(response.status).toBe(400)
    expect(mcp.createToken).not.toHaveBeenCalled()
  })
})
