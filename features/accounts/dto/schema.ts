import { z } from "zod"

import { RoleSchema } from "@/features/roles/dto/schema"
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/password-policy"

// Un email libre : seul le format est validé, aucune contrainte de domaine.
export const EMAIL_INVALID_MESSAGE = "Adresse email invalide."

export const CurrentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  mustChangePassword: z.boolean(),
  role: RoleSchema.nullable(),
})

export type CurrentUser = z.infer<typeof CurrentUserSchema>

export const bootstrapAdminSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(EMAIL_INVALID_MESSAGE).toLowerCase(),
  // Absent : un mot de passe temporaire est généré et le changement est forcé.
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE)
    .optional(),
})

export type BootstrapAdminDto = z.infer<typeof bootstrapAdminSchema>
