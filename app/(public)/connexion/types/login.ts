import { z } from "zod"

// Connexion : on ne rejoue pas la politique de mot de passe (12 car. min.) ici, elle ne
// s'applique qu'à sa création ; un champ vide est la seule erreur utile côté client.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Saisissez votre identifiant.")
    .pipe(z.email("Format attendu : prenom.nom@dynasty8.us.")),
  password: z.string().min(1, "Saisissez votre mot de passe."),
  rememberMe: z.boolean(),
})

export type LoginValues = z.infer<typeof loginSchema>

export type LoginResult =
  { ok: true; redirectTo: string } | { ok: false; message: string }
