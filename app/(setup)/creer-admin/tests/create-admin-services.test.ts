// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { Conflict } from "@/core/http/http-errors"
import { ValidationError } from "@/lib/errors"

const bootstrapAdmin = vi.hoisted(() => vi.fn())
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { bootstrapAdmin },
}))

import { createAdminAction } from "../services/create-admin-action"

const dto = {
  email: "jean.dupont@dynasty8.us",
  password: "un-mot-de-passe-long",
  employee: {
    firstName: "Jean",
    lastName: "Dupont",
    gender: "male" as const,
    phone: "555-0142",
    birthDate: "",
  },
}

beforeEach(() => {
  bootstrapAdmin.mockReset()
})

describe("createAdminAction", () => {
  test("délègue la création au service et renvoie ok", async () => {
    bootstrapAdmin.mockResolvedValue({
      email: dto.email,
      temporaryPassword: null,
    })
    expect(await createAdminAction(dto)).toEqual({ ok: true })
    expect(bootstrapAdmin).toHaveBeenCalledWith(dto)
  })

  test("un Admin existe déjà : refus métier, pas d'exception", async () => {
    bootstrapAdmin.mockRejectedValue(new Conflict("déjà là"))
    const result = await createAdminAction(dto)
    expect(result).toEqual({
      ok: false,
      message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
    })
  })

  test("une entrée invalide renvoie le message de validation", async () => {
    const zodError = z.string().safeParse(1).error!
    bootstrapAdmin.mockRejectedValue(new ValidationError(zodError))
    const result = await createAdminAction(dto)
    expect(result.ok).toBe(false)
  })

  test("une panne inattendue remonte (erreur serveur), sans fuite de détail", async () => {
    bootstrapAdmin.mockRejectedValue(new Error("connexion à la base refusée"))
    await expect(createAdminAction(dto)).rejects.toThrow("connexion à la base")
  })
})
