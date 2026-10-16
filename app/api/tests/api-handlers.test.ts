// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import {
  ERROR_REASON,
  ForbiddenError,
  PasswordChangeRequiredError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { handleApiError } from "../api-handlers"

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("handleApiError", () => {
  test.each([
    [new UnauthenticatedError(), 401, ERROR_REASON.unauthenticated],
    [
      new PasswordChangeRequiredError(),
      403,
      ERROR_REASON.passwordChangeRequired,
    ],
    [new ForbiddenError("account:block"), 403, ERROR_REASON.forbidden],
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
