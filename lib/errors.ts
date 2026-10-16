import type { ZodError } from "zod"

import { BadRequest, Forbidden, Unauthorized } from "@/core/http/http-errors"

// Erreurs levées par les services métier. Elles héritent des erreurs HTTP de
// `core/http/http-errors.ts` : `handleApiError` en tire le statut, le message et la
// `reason` (code stable que le client peut tester sans lire le message).

export const ERROR_REASON = {
  unauthenticated: "UNAUTHENTICATED",
  passwordChangeRequired: "PASSWORD_CHANGE_REQUIRED",
  forbidden: "FORBIDDEN",
  validation: "VALIDATION_ERROR",
} as const

// 401
export class UnauthenticatedError extends Unauthorized {
  readonly reason = ERROR_REASON.unauthenticated
  constructor() {
    super("Authentification requise.")
  }
}

// 403 : connecté, mais doit changer son mot de passe avant toute autre action.
export class PasswordChangeRequiredError extends Forbidden {
  readonly reason = ERROR_REASON.passwordChangeRequired
  constructor() {
    super("Le mot de passe doit être changé avant de continuer.")
  }
}

// 403
export class ForbiddenError extends Forbidden {
  readonly reason = ERROR_REASON.forbidden
  constructor(readonly permission: string) {
    super(`Permission manquante : ${permission}.`)
  }
}

// 400 : entrée refusée par un validator (`dto/validator.ts`).
export class ValidationError extends BadRequest {
  readonly reason = ERROR_REASON.validation
  constructor(readonly zodError: ZodError) {
    super(zodError.issues[0]?.message ?? "Données invalides.")
  }
}
