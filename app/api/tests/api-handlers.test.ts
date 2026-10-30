// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { handleApiError, readJsonBody, readSearchParams } from "../api-handlers"

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("handleApiError", () => {
  test.each([
    [new UnauthenticatedError(), 401, ERROR_REASON.unauthenticated],
    [new ForbiddenError("account:suspend"), 403, ERROR_REASON.forbidden],
    [
      new ValidationError(z.email().safeParse("pas-un-email").error!),
      400,
      ERROR_REASON.validation,
    ],
  ])("erreur métier %o → %i avec sa reason", async (error, status, reason) => {
    const response = await handleApiError(error)
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ message: error.message, reason })
  })

  test("erreur HTTP sans reason", async () => {
    const response = await handleApiError(new NotFound("Bien introuvable."))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Bien introuvable." })
  })

  test("erreur inconnue → 500", async () => {
    const response = await handleApiError(new Error("boom"))
    expect(response.status).toBe(500)
  })
})

describe("readJsonBody", () => {
  const post = (body: string) =>
    new Request("http://localhost/api", { method: "POST", body })

  test("renvoie l'objet JSON du corps", async () => {
    expect(await readJsonBody(post('{"a":1}'))).toEqual({ a: 1 })
  })

  test.each([["pas du json"], ["[1,2]"], ["null"], ["12"], [""]])(
    "corps %j → BadRequest (400)",
    async (body) => {
      await expect(readJsonBody(post(body))).rejects.toMatchObject({
        code: 400,
      })
    }
  )
})

describe("readSearchParams", () => {
  test("renvoie la query string en objet de texte", () => {
    const request = new Request(
      "http://localhost/api?page=2&search=jean%20dupont"
    )
    expect(readSearchParams(request)).toEqual({
      page: "2",
      search: "jean dupont",
    })
  })

  test("sans query string : objet vide", () => {
    expect(readSearchParams(new Request("http://localhost/api"))).toEqual({})
  })
})
