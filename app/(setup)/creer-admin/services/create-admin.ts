import { authClient } from "@/lib/auth-client"
import { ROUTES } from "@/lib/routes"

import type {
  CreateAdminResult,
  CreateAdminValues,
} from "../types/create-admin"
import { createAdminAction } from "./create-admin-action"

const FAILURE_MESSAGE = "Création impossible. Réessayez dans un instant."

// Connecte le compte qui vient d'être créé, avec le mot de passe que l'on vient de saisir.
async function signInCreatedAdmin(values: CreateAdminValues): Promise<boolean> {
  try {
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    })
    return !error
  } catch {
    return false
  }
}

// Création du premier Admin, puis connexion immédiate, côté navigateur. La session ne
// s'ouvre pas dans la server action : y poser un cookie fait re-rendre la page courante,
// dont le layout `(setup)` renverrait aussitôt vers `/connexion` (un Admin existe désormais)
// avant la redirection voulue vers le tableau de bord.
// `confirmPassword` ne part pas au serveur : il ne sert qu'à éviter une faute de frappe. Le
// compte et la fiche employé partent ensemble : un compte est toujours rattaché à un employé.
export async function createAdmin(
  values: CreateAdminValues
): Promise<CreateAdminResult> {
  let created
  try {
    created = await createAdminAction({
      email: values.email,
      password: values.password,
      employee: {
        firstName: values.firstName,
        lastName: values.lastName,
        gender: values.gender,
        birthDate: values.birthDate,
        phone: values.phone,
        iban: values.iban,
      },
    })
  } catch {
    // Une server action qui lève (base injoignable…) rejette l'appel : message générique.
    return { ok: false, message: FAILURE_MESSAGE }
  }
  if (!created.ok) return created

  const signedIn = await signInCreatedAdmin(values)
  return {
    ok: true,
    redirectTo: signedIn ? ROUTES.dashboard : ROUTES.signIn,
  }
}
