"use server"

import type { ChangeMyPasswordDto } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import type { FormActionResult } from "../types/profile"

const SESSION_EXPIRED_MESSAGE = "Votre session a expiré. Reconnectez-vous."

// Server action : change le mot de passe du compte connecté, sans demander l'actuel (la session
// suffit). Les refus métier reviennent en résultat, le reste remonte et devient une erreur
// serveur.
export async function changePasswordAction(
  dto: ChangeMyPasswordDto
): Promise<FormActionResult> {
  try {
    await AccountsServicesImpl.changeMyPassword(dto)
    return { ok: true }
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message }
    }
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: SESSION_EXPIRED_MESSAGE }
    }
    throw error
  }
}
