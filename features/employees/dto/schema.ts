import { z } from "zod"

export const EMPLOYEE_GENDERS = ["male", "female"] as const

// Libre : l'IBAN de l'agence est un identifiant de jeu (« ASSADI »), pas un vrai IBAN : aucun
// format ni clé de contrôle n'est vérifié, seulement une longueur raisonnable.
export const IBAN_MAX_LENGTH = 34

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
  gender: z.enum(EMPLOYEE_GENDERS),
  // `AAAA-MM-JJ`, ou vide quand elle n'est pas renseignée.
  birthDate: z.string(),
  phone: z.string(),
  // Grade = nom du rôle du compte lié (grade = rôle) : lecture seule, jamais saisi ici.
  // Toujours une chaîne ; vide quand le compte n'a pas de rôle.
  grade: z.string(),
  // Verrouillé aussi : renseigné par un administrateur. Vide quand il ne l'est pas.
  iban: z.string(),
  // Verrouillés : relèvent d'un administrateur.
  sectors: z.array(z.string()),
  updatedAt: z.date(),
})

export type EmployeeProfile = z.infer<typeof EmployeeProfileSchema>

// Ce que l'employé modifie lui-même sur sa fiche (grade, IBAN et secteurs : non).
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

// Fiche renseignée à la création d'un employé (aujourd'hui : le premier Admin, qui saisit la
// sienne ; demain les pages Employés). Mêmes règles que « Mon profil » pour prénom, nom,
// date de naissance et téléphone ; le genre est obligatoire, l'IBAN facultatif. Le téléphone
// est obligatoire : « Mon profil » l'exige à chaque enregistrement.
export const ibanSchema = z
  .string()
  .trim()
  .max(
    IBAN_MAX_LENGTH,
    `IBAN trop long (${IBAN_MAX_LENGTH} caractères au plus).`
  )

export const newEmployeeSchema = updateMyProfileSchema.extend({
  gender: z.enum(EMPLOYEE_GENDERS, "Choisissez un genre."),
  iban: ibanSchema.default(""),
})

// Ce que l'appelant fournit (l'IBAN peut manquer) ; `NewEmployee` est la valeur validée.
export type NewEmployeeDto = z.input<typeof newEmployeeSchema>
export type NewEmployee = z.infer<typeof newEmployeeSchema>
