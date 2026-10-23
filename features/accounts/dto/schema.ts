import { z } from "zod"

// Import d'un DTO d'une autre feature (zod seul, aucun code serveur) : le premier Admin
// saisit en même temps sa fiche employé.
import { newEmployeeSchema } from "@/features/employees/dto/schema"
import { EMAIL_INVALID_MESSAGE } from "@/lib/email-policy"
import { RoleSchema } from "@/features/roles/dto/schema"
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/password-policy"

export const CurrentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  // La fiche employé du compte (non supprimée), null si le compte n'en a pas. Les données qui
  // appartiennent à une personne (ses liens utiles) se rattachent à la fiche, pas au compte.
  employeeId: z.string().nullable(),
  role: RoleSchema.nullable(),
})

export type CurrentUser = z.infer<typeof CurrentUserSchema>

// Ce que la page « Mon profil » lit du compte connecté, en plus de `CurrentUser`.
export const MyAccountSchema = z.object({
  memberSince: z.date(),
  // Début de la session courante : l'app ne garde pas d'historique des connexions.
  lastSignInAt: z.date(),
  // null : jamais changé depuis la création du compte (ou compte sans mot de passe).
  passwordChangedAt: z.date().nullable(),
})

export type MyAccount = z.infer<typeof MyAccountSchema>

// Changement d'email du compte connecté : effet immédiat, sans lien de confirmation (l'app
// n'envoie pas d'email). Le mot de passe actuel est redemandé.
export const changeEmailSchema = z.object({
  newEmail: z.email(EMAIL_INVALID_MESSAGE).toLowerCase(),
  currentPassword: z.string().min(1, "Saisissez votre mot de passe actuel."),
})

export type ChangeEmailDto = z.infer<typeof changeEmailSchema>

// Suppression du compte connecté : le mot de passe actuel est redemandé (une session volée
// ne suffit pas à détruire le compte).
export const deleteMyAccountSchema = z.object({
  currentPassword: z.string().min(1, "Saisissez votre mot de passe actuel."),
})

export type DeleteMyAccountDto = z.infer<typeof deleteMyAccountSchema>

// Premier Admin : son compte (email, mot de passe) et sa fiche employé, créés ensemble. Le
// compte est toujours rattaché à un employé ; `user.name` en est déduit (« prénom nom »).
export const bootstrapAdminSchema = z.object({
  email: z.email(EMAIL_INVALID_MESSAGE).toLowerCase(),
  // Absent : un mot de passe temporaire est généré (affiché une seule fois).
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE)
    .optional(),
  employee: newEmployeeSchema,
})

export type BootstrapAdminDto = z.input<typeof bootstrapAdminSchema>
