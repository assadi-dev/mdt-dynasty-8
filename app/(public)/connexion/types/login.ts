import { z } from "zod"

import { EMAIL_INVALID_MESSAGE } from "@/features/accounts/dto/schema"

// Connexion : on ne rejoue pas la politique de mot de passe (8 car. min.) ici, elle ne
// s'applique qu'à sa création ; un champ vide est la seule erreur utile côté client.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Saisissez votre email.")
    .pipe(z.email(EMAIL_INVALID_MESSAGE).toLowerCase()),
  password: z.string().min(1, "Saisissez votre mot de passe."),
  rememberMe: z.boolean(),
})

export type LoginValues = z.infer<typeof loginSchema>

export type LoginResult =
  { ok: true; redirectTo: string } | { ok: false; message: string }
