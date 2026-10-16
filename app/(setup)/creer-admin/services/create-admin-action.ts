"use server"

import { Conflict } from "@/core/http/http-errors"
import type { BootstrapAdminDto } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import type { CreateAdminActionResult } from "../types/create-admin"

// Server action : crée le premier Admin, sans ouvrir de session (voir `createAdmin`, qui
// connecte ensuite depuis le navigateur). Accessible sans session (il n'y a aucun compte),
// donc `bootstrapAdmin` revalide tout et refuse s'il existe déjà un Admin, quelle que soit
// la page d'où vient l'appel. Les refus métier reviennent en résultat ; le reste (base
// injoignable…) remonte et devient une erreur serveur.
export async function createAdminAction(
  dto: BootstrapAdminDto
): Promise<CreateAdminActionResult> {
  try {
    await AccountsServicesImpl.bootstrapAdmin(dto)
    return { ok: true }
  } catch (error) {
    if (error instanceof Conflict) {
      return {
        ok: false,
        message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
      }
    }
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message }
    }
    throw error
  }
}
