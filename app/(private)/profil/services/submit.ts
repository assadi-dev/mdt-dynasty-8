import { authClient } from "@/lib/auth-client"

import type {
  ChangeEmailValues,
  ChangePasswordValues,
  DeleteAccountValues,
  FormActionResult,
  PersonalInfoValues,
} from "../types/profile"
import { changeEmailAction } from "./change-email-action"
import { deleteAccountAction } from "./delete-account-action"
import { signOutEverywhereAction } from "./sign-out-everywhere-action"
import { updateProfileAction } from "./update-profile-action"

const FAILURE_MESSAGE = "Enregistrement impossible. Réessayez dans un instant."
const RATE_LIMITED_STATUS = 429
const RATE_LIMIT_MESSAGE =
  "Trop de tentatives. Patientez une minute avant de réessayer."

// Code renvoyé par Better Auth quand le mot de passe actuel est faux.
const PASSWORD_ERROR_MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: "Mot de passe actuel incorrect.",
}

// Une server action qui lève (base injoignable…) rejette l'appel : message générique.
export async function submitPersonalInfo(
  values: PersonalInfoValues
): Promise<FormActionResult> {
  try {
    return await updateProfileAction(values)
  } catch {
    return { ok: false, message: FAILURE_MESSAGE }
  }
}

export async function submitEmailChange(
  values: ChangeEmailValues
): Promise<FormActionResult> {
  try {
    return await changeEmailAction(values)
  } catch {
    return { ok: false, message: FAILURE_MESSAGE }
  }
}

export async function submitSignOutEverywhere(): Promise<FormActionResult> {
  try {
    return await signOutEverywhereAction()
  } catch {
    return {
      ok: false,
      message: "Déconnexion impossible. Réessayez dans un instant.",
    }
  }
}

export async function submitAccountDeletion(
  values: DeleteAccountValues
): Promise<FormActionResult> {
  try {
    return await deleteAccountAction(values)
  } catch {
    return {
      ok: false,
      message: "Suppression impossible. Réessayez dans un instant.",
    }
  }
}

type AuthError = { code?: string; message?: string; status?: number }

export function changePasswordErrorMessage(error: AuthError): string {
  if (error.status === RATE_LIMITED_STATUS) return RATE_LIMIT_MESSAGE
  const key = error.code ?? error.message
  return (key && PASSWORD_ERROR_MESSAGES[key]) || FAILURE_MESSAGE
}

// Depuis le navigateur, comme la connexion : l'endpoint `/change-password` de Better Auth
// vérifie le mot de passe actuel et applique sa limite de requêtes (5 par minute). Les
// sessions des autres appareils sont coupées ; celle-ci reste ouverte.
// `confirmPassword` ne part pas au serveur : il ne sert qu'à éviter une faute de frappe.
export async function submitPasswordChange(
  values: ChangePasswordValues
): Promise<FormActionResult> {
  try {
    const { error } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: true,
    })
    if (error) return { ok: false, message: changePasswordErrorMessage(error) }
    return { ok: true }
  } catch {
    // Réseau coupé : le client Better Auth lève au lieu de renvoyer `error`.
    return { ok: false, message: FAILURE_MESSAGE }
  }
}
