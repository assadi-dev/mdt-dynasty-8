import { z } from "zod"

import {
  changeEmailSchema,
  changeMyPasswordSchema,
  deleteMyAccountSchema,
} from "@/features/accounts/dto/schema"
import { updateMyProfileSchema } from "@/features/employees/dto/schema"

// Onglets de la page, dans l'ordre d'affichage ; `view` dans l'URL.
export const PROFILE_TABS = [
  "informations",
  "securite",
  "activites",
  "preferences",
] as const
export type ProfileTab = (typeof PROFILE_TABS)[number]
export const DEFAULT_PROFILE_TAB: ProfileTab = "informations"
export const PROFILE_TAB_PARAM = "view"

// Une tuile de coordonnées de la carte profil ; la carte choisit son icône d'après `key`.
export type ProfileTileKey = "email" | "phone" | "iban" | "lastSignIn"
export type ProfileTile = { key: ProfileTileKey; label: string; value: string }

// Réponse d'une action de formulaire : la réussite, ou le message à afficher en alerte.
export type FormActionResult = { ok: true } | { ok: false; message: string }

// Informations personnelles : le formulaire reprend le DTO de la feature (une seule source
// de vérité avec le serveur).
export const personalInfoSchema = updateMyProfileSchema
export type PersonalInfoValues = z.infer<typeof personalInfoSchema>

// Changement d'email : même DTO que le serveur ; l'adresse est nettoyée des espaces avant
// la validation de son format.
export const changeEmailFormSchema = z.object({
  newEmail: z
    .string()
    .trim()
    .min(1, "Saisissez la nouvelle adresse e-mail.")
    .pipe(changeEmailSchema.shape.newEmail),
  currentPassword: changeEmailSchema.shape.currentPassword,
})
export type ChangeEmailValues = z.infer<typeof changeEmailFormSchema>

// Changement de mot de passe : AUCUN mot de passe actuel (la session suffit, décidé le 02/11/2026).
// Même DTO que le serveur (`newPassword`, longueur minimale seulement : la jauge sous le champ est
// indicative, saisie libre, ni règle de composition ni `trim`) ; le champ de confirmation n'existe
// que dans le formulaire.
export const changePasswordSchema = changeMyPasswordSchema
  .extend({
    confirmPassword: z.string().min(1, "Confirmez le nouveau mot de passe."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  })
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>

// Suppression du compte : même DTO que le serveur (le mot de passe actuel est redemandé).
export const deleteAccountFormSchema = deleteMyAccountSchema
export type DeleteAccountValues = z.infer<typeof deleteAccountFormSchema>

// Thème de l'interface : « system » suit le réglage de l'appareil. Les valeurs sont celles
// de `next-themes` (`useTheme`), qui garde le choix dans le navigateur.
export const THEME_OPTIONS = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
] as const
export type ThemeChoice = (typeof THEME_OPTIONS)[number]["value"]
