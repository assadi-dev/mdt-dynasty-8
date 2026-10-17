"use server"

import { Conflict } from "@/core/http/http-errors"
import type { ChangeEmailDto } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  InvalidPasswordError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { FormActionResult } from "../types/profile"

const SESSION_EXPIRED_MESSAGE = "Votre session a expiré. Reconnectez-vous."

// Server action : change l'email du compte connecté, mot de passe actuel redemandé. Les
// refus métier reviennent en résultat, le reste remonte et devient une erreur serveur.
export async function changeEmailAction(
  dto: ChangeEmailDto
): Promise<FormActionResult> {
  try {
    await AccountsServicesImpl.changeEmail(dto)
    return { ok: true }
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof InvalidPasswordError ||
      error instanceof Conflict
    ) {
      return { ok: false, message: error.message }
    }
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: SESSION_EXPIRED_MESSAGE }
    }
    throw error
  }
}
