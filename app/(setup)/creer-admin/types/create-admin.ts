import { z } from "zod"

import { bootstrapAdminSchema } from "@/features/accounts/dto/schema"
import { ibanSchema, newEmployeeSchema } from "@/features/employees/dto/schema"
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/password-policy"

// Étape 1 : le compte. Le format de l'email vient du DTO de la feature : une seule source de
// vérité avec le serveur (`bootstrapAdmin`). L'email est libre, aucune contrainte de domaine.
const accountFields = {
  email: z
    .string()
    .trim()
    .min(1, "Saisissez l'email de l'Admin.")
    .pipe(bootstrapAdminSchema.shape.email),
  // Longueur minimale seulement, saisie libre : ni règle de composition ni `trim`.
  password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE),
  confirmPassword: z.string().min(1, "Confirmez le mot de passe."),
}

// Étape 2 : la fiche employé. Mêmes champs et mêmes règles que le DTO de la feature
// `employees` (prénom, nom, genre, téléphone, date de naissance, IBAN), à plat dans le
// formulaire ; seul l'IBAN perd son défaut (`""`) pour que le formulaire n'ait qu'un type.
const employeeFields = { ...newEmployeeSchema.shape, iban: ibanSchema }

function passwordsMatch(values: { password: string; confirmPassword: string }) {
  return values.password === values.confirmPassword
}
const PASSWORDS_MISMATCH = {
  path: ["confirmPassword"],
  message: "Les mots de passe ne correspondent pas.",
}

// Validé à l'étape 1 (« Continuer »).
export const createAdminAccountSchema = z
  .object(accountFields)
  .refine(passwordsMatch, PASSWORDS_MISMATCH)

// Validé à l'envoi, à l'étape 2 : compte et fiche.
export const createAdminSchema = z
  .object({ ...accountFields, ...employeeFields })
  .refine(passwordsMatch, PASSWORDS_MISMATCH)

export type CreateAdminValues = z.infer<typeof createAdminSchema>

export type CreateAdminStep = 1 | 2

// Champs de chaque étape : « Continuer » ne valide (et n'affiche les erreurs) que ceux de
// l'étape 1.
export const ACCOUNT_STEP_FIELDS = [
  "email",
  "password",
  "confirmPassword",
] as const satisfies readonly (keyof CreateAdminValues)[]

export const CREATE_ADMIN_STEPS = [
  { id: 1, label: "Compte" },
  { id: 2, label: "Fiche employé" },
] as const satisfies readonly { id: CreateAdminStep; label: string }[]

// Réponse de la server action : la création seule.
export type CreateAdminActionResult =
  { ok: true } | { ok: false; message: string }

// Ce que voit le formulaire : création, puis connexion immédiate. `redirectTo` est le
// tableau de bord si l'Admin est connecté, la connexion si la session n'a pas pu s'ouvrir
// (le compte existe, il suffit de se connecter).
export type CreateAdminResult =
  { ok: true; redirectTo: string } | { ok: false; message: string }
