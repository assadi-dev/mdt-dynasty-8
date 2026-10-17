// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  BadRequest,
  Forbidden,
  InternalError,
  NotFound,
} from "@/core/http/http-errors"

import { userFacingMessage } from "../http-error-message"

describe("userFacingMessage", () => {
  test("renvoie le message d'un refus (4xx), écrit pour l'utilisateur", () => {
    expect(userFacingMessage(new BadRequest("Saisissez le prénom."))).toBe(
      "Saisissez le prénom."
    )
    expect(userFacingMessage(new Forbidden("Permission manquante."))).toBe(
      "Permission manquante."
    )
    expect(userFacingMessage(new NotFound("Client introuvable."))).toBe(
      "Client introuvable."
    )
  })

  test("rien pour une panne serveur (5xx) : aucun détail technique", () => {
    expect(
      userFacingMessage(new InternalError("connection refused"))
    ).toBeUndefined()
  })

  test("rien pour une erreur sans statut (réseau, erreur inconnue)", () => {
    expect(userFacingMessage(new TypeError("Failed to fetch"))).toBeUndefined()
    expect(userFacingMessage("boom")).toBeUndefined()
    expect(userFacingMessage(undefined)).toBeUndefined()
  })
})
