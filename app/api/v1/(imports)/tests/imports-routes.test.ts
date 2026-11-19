// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest } from "@/core/http/http-errors"
import { ImportsServicesImpl } from "@/features/imports/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
} from "@/lib/errors"

import { POST } from "../import/transaction/route"

vi.mock("@/features/imports/services", () => ({
  ImportsServicesImpl: { transaction: vi.fn() },
}))

const imports = vi.mocked(ImportsServicesImpl)

const body = { service: "Location LS" }

function request(content: unknown = body) {
  return new NextRequest("http://localhost/api/v1/import/transaction", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(content),
  })
}

const result = {
  transactionId: "transaction-id",
  clientCreated: false,
  sellerCreated: false,
  warnings: [],
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("POST /import/transaction", () => {
  test("201 quand la transaction est écrite", async () => {
    imports.transaction.mockResolvedValue({ status: "created", ...result })

    const response = await POST(request())

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ status: "created", ...result })
    expect(imports.transaction).toHaveBeenCalledWith(body)
  })

  test("200 quand elle existe déjà", async () => {
    imports.transaction.mockResolvedValue({ status: "existing", ...result })

    const response = await POST(request())

    expect(response.status).toBe(200)
    expect((await response.json()).status).toBe("existing")
  })

  test("200 pour un essai à blanc", async () => {
    imports.transaction.mockResolvedValue({
      status: "ready",
      ...result,
      transactionId: null,
    })

    expect((await POST(request())).status).toBe(200)
  })

  test("400 et son message quand un lien est introuvable", async () => {
    imports.transaction.mockRejectedValue(
      new BadRequest("Client « Mitch Crown » introuvable.")
    )

    const response = await POST(request())

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe(
      "Client « Mitch Crown » introuvable."
    )
  })

  test("sans session : 401", async () => {
    imports.transaction.mockRejectedValue(new UnauthenticatedError())

    const response = await POST(request())

    expect(response.status).toBe(401)
    expect((await response.json()).reason).toBe(ERROR_REASON.unauthenticated)
  })

  test("sans le droit système : 403", async () => {
    imports.transaction.mockRejectedValue(new ForbiddenError("import:run"))

    const response = await POST(request())

    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })

  test("un corps qui n'est pas un objet JSON : 400, le service n'est pas appelé", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/v1/import/transaction", {
        method: "POST",
        body: "pas du json",
      })
    )

    expect(response.status).toBe(400)
    expect(imports.transaction).not.toHaveBeenCalled()
  })
})
