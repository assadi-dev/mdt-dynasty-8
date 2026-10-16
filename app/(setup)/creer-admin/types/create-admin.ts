import { z } from "zod"

import { bootstrapAdminSchema } from "@/features/accounts/dto/schema"
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/password-policy"

// Formulaire de création du premier Admin. Le format de l'email vient du DTO de la
// feature : une seule source de vérité avec le serveur (`bootstrapAdmin`). L'email est
// libre, aucune contrainte de domaine.
export const createAdminSchema = z
  .object({
    name: z.string().trim().min(1, "Saisissez le nom de l'Admin."),
    email: z
      .string()
      .trim()
      .min(1, "Saisissez l'email de l'Admin.")
      .pipe(bootstrapAdminSchema.shape.email),
    // Longueur minimale seulement, saisie libre : ni règle de composition ni `trim`.
    password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE),
    confirmPassword: z.string().min(1, "Confirmez le mot de passe."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  })

export type CreateAdminValues = z.infer<typeof createAdminSchema>

// Réponse de la server action : la création seule.
export type CreateAdminActionResult =
  { ok: true } | { ok: false; message: string }

// Ce que voit le formulaire : création, puis connexion immédiate. `redirectTo` est le
// tableau de bord si l'Admin est connecté, la connexion si la session n'a pas pu s'ouvrir
// (le compte existe, il suffit de se connecter).
export type CreateAdminResult =
  { ok: true; redirectTo: string } | { ok: false; message: string }
