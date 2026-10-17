"use server"

import type { UpdateMyProfileDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import type { FormActionResult } from "../types/profile"

const SESSION_EXPIRED_MESSAGE = "Votre session a expiré. Reconnectez-vous."

// Server action : met à jour sa propre fiche. Les refus métier reviennent en résultat,
// le reste (base injoignable…) remonte et devient une erreur serveur.
export async function updateProfileAction(
  dto: UpdateMyProfileDto
): Promise<FormActionResult> {
  try {
    await EmployeesServicesImpl.updateMyProfile(dto)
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
