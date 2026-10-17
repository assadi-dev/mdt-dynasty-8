import { z } from "zod"

// Chiffres et séparateurs usuels d'un numéro RP (« 555-0142 »).
const PHONE_PATTERN = /^[0-9 ()+.-]+$/
const PHONE_MAX_LENGTH = 20

// `AAAA-MM-JJ` ou vide (facultatif) ; une date future est refusée.
function isBirthDateValid(value: string) {
  if (value === "") return true
  if (!z.iso.date().safeParse(value).success) return false
  return value <= new Date().toISOString().slice(0, 10)
}

// Fiche RH de l'employé connecté, telle que « Mon profil » l'affiche. Les valeurs absentes
// en base reviennent vides (`""`, `[]`) : l'UI n'a pas de `null` à gérer.
export const EmployeeProfileSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  gender: z.enum(["male", "female"]).nullable(),
  // `AAAA-MM-JJ`, ou vide quand elle n'est pas renseignée.
  birthDate: z.string(),
  phone: z.string(),
  // Le grade est le rôle du compte lié (« poste = rôle ») : lecture seule, jamais saisi ici.
  position: z.string().nullable(),
  // Verrouillé : attribué par un administrateur.
  matricule: z.string(),
  // Verrouillés aussi : relèvent d'un administrateur.
  sectors: z.array(z.string()),
  updatedAt: z.date(),
})

export type EmployeeProfile = z.infer<typeof EmployeeProfileSchema>

// Ce que l'employé modifie lui-même sur sa fiche (poste et matricule : non).
export const updateMyProfileSchema = z.object({
  firstName: z.string().trim().min(1, "Saisissez votre prénom."),
  lastName: z.string().trim().min(1, "Saisissez votre nom."),
  birthDate: z.string().refine(isBirthDateValid, "Date de naissance invalide."),
  phone: z
    .string()
    .trim()
    .min(1, "Saisissez votre numéro de téléphone.")
    .max(PHONE_MAX_LENGTH, "Numéro de téléphone trop long.")
    .regex(PHONE_PATTERN, "Numéro de téléphone invalide."),
})

export type UpdateMyProfileDto = z.infer<typeof updateMyProfileSchema>
