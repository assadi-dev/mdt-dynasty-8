import { z } from "zod"

import { listParam, paginatedSchema } from "@/core/params"
// Import d'un DTO d'une autre feature (zod seul, aucun code serveur) : le premier Admin
// saisit en même temps sa fiche employé.
import { newEmployeeSchema } from "@/features/employees/dto/schema"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"
import { EMAIL_INVALID_MESSAGE } from "@/lib/email-policy"
import { RoleSchema, RoleSummarySchema } from "@/features/roles/dto/schema"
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

// Changement de mot de passe du compte connecté : la session suffit, le mot de passe actuel
// n'est PAS demandé (moins de friction, décidé le 02/11/2026 : cf. `decisions/profil.md`). Seule
// la longueur minimale s'applique. Le champ de confirmation reste côté formulaire.
export const changeMyPasswordSchema = z.object({
  newPassword: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE),
})

export type ChangeMyPasswordDto = z.infer<typeof changeMyPasswordSchema>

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

// Le statut d'un compte, pour filtrer la liste : suspendu tant qu'une suspension court (table
// `employee_suspensions`), actif sinon.
export const ACCOUNT_STATUSES = ["active", "suspended"] as const

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]

// Colonnes sur lesquelles la liste des comptes se trie.
export const ACCOUNT_SORT_FIELDS = [
  "lastName",
  "email",
  "lastSignInAt",
  "createdAt",
] as const

// Un compte de connexion tel que la page Comptes le montre : l'identité vient de la fiche employé
// qui le porte (elle fait foi), le reste du compte. Aucune donnée RH (IBAN, téléphone, naissance).
// Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const AccountSchema = z.object({
  // L'id du compte (`user.id`).
  id: z.string(),
  // La fiche qui porte le compte : les actions (suspendre, mot de passe, rôle) passent par elle.
  employeeId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  // La photo de la fiche : l'adresse stable du fichier (`toMediaUrl`, servie sous session), null sans photo. La
  // liste affiche alors les initiales. Ce n'est pas `user.image`, que l'application n'utilise pas.
  photoUrl: z.string().nullable(),
  // L'identifiant de connexion.
  email: z.string(),
  // Le grade de l'employé. Null tant que le compte n'a pas de rôle.
  role: RoleSummarySchema.nullable(),
  // Une suspension court (sans fin, ou fin pas atteinte).
  suspended: z.boolean(),
  // Début de la session ouverte la plus récente. L'app ne garde pas d'historique des connexions :
  // une session fermée (déconnexion, suspension, nouveau mot de passe) n'en laisse aucune trace,
  // d'où null pour un compte sans session ouverte.
  lastSignInAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
})

export type Account = z.infer<typeof AccountSchema>

export const AccountCollectionSchema = paginatedSchema(AccountSchema)

// Recherche : chaque mot doit se retrouver dans le prénom, le nom ou l'identifiant. Filtres :
// `status` (`active`, `suspended` ; absent : tous), `roleIds` (un ou plusieurs rôles ;
// `roleIds=a,b` en query string).
export const listAccountsSchema = createCollectionQuerySchema({
  sortFields: ACCOUNT_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    status: z.enum(ACCOUNT_STATUSES, "Statut invalide.").optional(),
    roleIds: listParam("Rôle invalide.").optional(),
  },
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListAccountsQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListAccountsDto = z.input<typeof listAccountsSchema>
export type ListAccountsQuery = z.infer<typeof listAccountsSchema>
