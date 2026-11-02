import type {
  ChangeEmailValues,
  ChangePasswordValues,
  DeleteAccountValues,
  FormActionResult,
  PersonalInfoValues,
} from "../types/profile"
import { changeEmailAction } from "./change-email-action"
import { changePasswordAction } from "./change-password-action"
import { deleteAccountAction } from "./delete-account-action"
import { signOutEverywhereAction } from "./sign-out-everywhere-action"
import { updateProfileAction } from "./update-profile-action"

const FAILURE_MESSAGE = "Enregistrement impossible. Réessayez dans un instant."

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

// Aucun mot de passe actuel : la session suffit. Les autres appareils sont déconnectés, celui-ci
// reste ouvert. `confirmPassword` ne part pas au serveur : il ne sert qu'à éviter une faute de
// frappe.
export async function submitPasswordChange(
  values: ChangePasswordValues
): Promise<FormActionResult> {
  try {
    return await changePasswordAction({ newPassword: values.newPassword })
  } catch {
    return { ok: false, message: FAILURE_MESSAGE }
  }
}
