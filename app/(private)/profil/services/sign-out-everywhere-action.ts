"use server"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError } from "@/lib/errors"

import type { FormActionResult } from "../types/profile"

const SESSION_EXPIRED_MESSAGE = "Votre session a expiré. Reconnectez-vous."

// Server action : ferme toutes les sessions du compte connecté, celle-ci comprise (le
// cookie est retiré). Une session déjà expirée reste un refus lisible ; le reste (base
// injoignable…) remonte et devient une erreur serveur.
export async function signOutEverywhereAction(): Promise<FormActionResult> {
  try {
    await AccountsServicesImpl.signOutEverywhere()
    return { ok: true }
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: SESSION_EXPIRED_MESSAGE }
    }
    throw error
  }
}
