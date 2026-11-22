import { z } from "zod"

import { createdAtSchema } from "@/core/dates"
import { ORDER_DIRECTIONS, listParam, paginatedSchema } from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"
import { RoleSummarySchema } from "@/features/roles/dto/schema"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/password-policy"
import {
  PHONE_MAX_LENGTH,
  PHONE_PATTERN,
  PHONE_SUFFIX_MAX_LENGTH,
} from "@/lib/phone"

export const EMPLOYEE_GENDERS = ["male", "female"] as const

// Combien de temps vaut l'adresse signée d'une photo rendue avec l'employé (secondes) : comme celle
// des photos d'un bien, assez pour qu'une page ouverte un moment recharge ses images, bien en deçà de
// la limite de la signature (7 jours).
export const EMPLOYEE_PHOTO_URL_EXPIRES = 60 * 60

// Libre : l'IBAN de l'agence est un identifiant de jeu (« ASSADI »), pas un vrai IBAN : aucun
// format ni clé de contrôle n'est vérifié, seulement une longueur raisonnable.
export const IBAN_MAX_LENGTH = 34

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

// ---------------------------------------------------------------------------------------------
// Gestion des employés (pages Employés) : un employé a toujours un compte de connexion, créé et
// supprimé avec lui (cf. `decisions/employes.md`).

// Le compte d'un employé se connecte avec `<identifiant>@<ACCOUNT_EMAIL_DOMAIN>` : le domaine est
// verrouillé (`core/accounts.ts`), seul l'identifiant se saisit (convention `prenom.nom`).
export const EMPLOYEE_NAME_MAX_LENGTH = 60
export const EMPLOYEE_LOGIN_MAX_LENGTH = 40
// Lettres minuscules et chiffres, séparés par un point, un tiret ou un tiret bas
// (`marc.dupont`, `jean-marc.le-gall`) : jamais de `@`, d'espace ni de séparateur aux bords.
const LOGIN_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/
export const EMPLOYEE_SECTORS_MAX = 10
export const EMPLOYEE_SECTOR_MAX_LENGTH = 50
// Plafond des zones d'une affectation : borne la taille de la requête (le service vérifie chaque zone).
export const EMPLOYEE_ZONES_MAX = 20

// Le statut du compte d'un employé, pour filtrer la liste.
export const EMPLOYEE_STATUSES = ["active", "suspended"] as const

export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number]

// Colonnes sur lesquelles la liste se trie.
export const EMPLOYEE_SORT_FIELDS = [
  "lastName",
  "firstName",
  "createdAt",
  "updatedAt",
] as const

// Employé tel qu'il circule dans l'app. Les valeurs absentes en base reviennent vides (`""`,
// `[]`) : l'UI n'a pas de `null` à gérer. Les dates arrivent en texte ISO quand le front lit
// l'API : `coerce` les relit en `Date`.
export const EmployeeAccountSchema = z.object({
  id: z.string(),
  // L'identifiant de connexion.
  email: z.string(),
  // Le compte est bloqué et le blocage court encore (sans fin, ou fin pas atteinte).
  suspended: z.boolean(),
  // Le grade de l'employé est le rôle de son compte. Null tant que le compte n'a pas de rôle.
  role: RoleSummarySchema.nullable(),
})

// Les grades qu'un employé peut avoir (les rôles), du plus haut rang au plus bas : les choix du
// filtre « Grade » de la liste. `assignable` : l'utilisateur connecté peut donner ce grade (rang
// inférieur au sien, droits qu'il possède ; un Admin les donne tous) — les seuls que le formulaire
// d'ajout propose.
export const EmployeeGradeSchema = RoleSummarySchema.extend({
  assignable: z.boolean(),
})

export const EmployeeGradesSchema = z.array(EmployeeGradeSchema)

export type EmployeeGrade = z.infer<typeof EmployeeGradeSchema>

// Une zone de l'affectation d'un employé : son identifiant et son nom, pour l'afficher sans autre lecture (la liste
// des employés n'exige pas `zone:read`, qui ne sert qu'à lire la liste des zones elle-même).
export const EmployeeZoneSchema = z.object({
  id: z.string(),
  name: z.string(),
})

export type EmployeeZone = z.infer<typeof EmployeeZoneSchema>

export const EmployeeSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  gender: z.enum(EMPLOYEE_GENDERS),
  // `AAAA-MM-JJ`, ou vide quand elle n'est pas renseignée.
  birthDate: z.string(),
  phone: z.string(),
  iban: z.string(),
  sectors: z.array(z.string()),
  // Affectation : les zones où l'employé travaille (identifiant et nom), dans l'ordre du nom. Vide quand il n'est
  // affecté à aucune ; une zone supprimée n'y figure plus. On l'écrit par `zoneIds` (les identifiants seuls).
  zones: z.array(EmployeeZoneSchema),
  // Un fichier de la table `medias`.
  photoId: z.string().nullable(),
  // L'adresse signée de la photo (lecture sans bucket public, valable `EMPLOYEE_PHOTO_URL_EXPIRES`
  // secondes) ; null sans photo, ou si l'adresse n'a pas pu être signée.
  photoUrl: z.string().nullable(),
  // Null pour une fiche sans compte (une donnée anormale : la création en crée toujours un).
  account: EmployeeAccountSchema.nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Employee = z.infer<typeof EmployeeSchema>

export const EmployeeCollectionSchema = paginatedSchema(EmployeeSchema)

export const employeeIdSchema = z.string().trim().min(1, "Employé introuvable.")

const roleIdSchema = z.string().trim().min(1, "Choisissez un grade.")

// Libellé libre tant que le catalogue des secteurs n'est pas défini.
const sectorSchema = z
  .string()
  .trim()
  .min(1, "Secteur invalide.")
  .max(
    EMPLOYEE_SECTOR_MAX_LENGTH,
    `Secteur trop long (${EMPLOYEE_SECTOR_MAX_LENGTH} caractères au plus).`
  )

// Les champs de la fiche, sans valeur par défaut : la création les complète, la modification
// n'en a pas (un défaut effacerait la valeur d'un champ non envoyé).
const employeeFields = {
  firstName: z
    .string()
    .trim()
    .min(1, "Saisissez le prénom.")
    .max(EMPLOYEE_NAME_MAX_LENGTH, "Prénom trop long."),
  lastName: z
    .string()
    .trim()
    .min(1, "Saisissez le nom.")
    .max(EMPLOYEE_NAME_MAX_LENGTH, "Nom trop long."),
  gender: z.enum(EMPLOYEE_GENDERS, "Choisissez un genre."),
  birthDate: z.string().refine(isBirthDateValid, "Date de naissance invalide."),
  phone: z
    .string()
    .trim()
    .min(1, "Saisissez le numéro de téléphone.")
    .max(PHONE_MAX_LENGTH, "Numéro de téléphone trop long.")
    .regex(PHONE_PATTERN, "Numéro de téléphone invalide."),
  iban: ibanSchema,
  // Les doublons sont retirés (« San Andreas » saisi deux fois ne compte qu'une fois).
  sectors: z
    .array(sectorSchema)
    .max(
      EMPLOYEE_SECTORS_MAX,
      `Pas plus de ${EMPLOYEE_SECTORS_MAX} secteurs par employé.`
    )
    .transform((sectors) => [...new Set(sectors)]),
  // Affectation : les zones où l'employé travaille (identifiants de la table `zones`). Les doublons sont retirés ;
  // une liste vide veut dire « aucune affectation » (à la modification, elle efface celle de l'employé ; l'omettre la
  // laisse telle quelle). Le service vérifie que chaque zone existe.
  zoneIds: z
    .array(z.string().trim().min(1, "Zone invalide."))
    .max(
      EMPLOYEE_ZONES_MAX,
      `Pas plus de ${EMPLOYEE_ZONES_MAX} zones par employé.`
    )
    .transform((zoneIds) => [...new Set(zoneIds)]),
}

// L'identifiant d'un compte (la partie avant `@<domaine>`) : le même schéma pour la création et pour la
// vérification, afin que « valide ici » veuille dire « accepté là ».
const loginSchema = z
  .string("Saisissez l'identifiant.")
  .trim()
  .toLowerCase()
  .min(1, "Saisissez l'identifiant.")
  .max(EMPLOYEE_LOGIN_MAX_LENGTH, "Identifiant trop long.")
  .regex(
    LOGIN_PATTERN,
    "Identifiant invalide : lettres, chiffres, points et tirets seulement."
  )

// Le téléphone tel que les **formulaires** de la page Employés le saisissent : ce qui suit le préfixe
// (« 1728 »), pas le numéro entier. `toPhone` (`lib/phone.ts`) le complète en « 555-1728 » à l'envoi :
// l'API, elle, reçoit toujours le numéro entier (`employeeFields.phone`, format large). Aucune longueur
// n'est imposée, seulement des chiffres ; la seule borne est celle de l'API (le numéro entier tient dans
// `PHONE_MAX_LENGTH` caractères), dite ici pour qu'elle s'affiche sous le champ plutôt qu'en erreur serveur.
export const phoneSuffixSchema = z
  .string()
  .trim()
  .min(1, "Saisissez le numéro de téléphone.")
  .regex(/^\d+$/, "Le numéro ne contient que des chiffres.")
  .max(PHONE_SUFFIX_MAX_LENGTH, "Numéro de téléphone trop long.")

// Création : la fiche et son compte de connexion, ensemble.
//  - `roleId` : le grade, donc le rôle du compte ;
//  - `login` : la partie avant `@<ACCOUNT_EMAIL_DOMAIN>`, en minuscules (le domaine est imposé) ;
//    absent, il se déduit du nom (`prenom.nom`) ;
//  - `password` : absent, un mot de passe temporaire est généré et rendu une seule fois.
export const createEmployeeSchema = z.object({
  ...employeeFields,
  birthDate: employeeFields.birthDate.default(""),
  iban: employeeFields.iban.default(""),
  sectors: employeeFields.sectors.default([]),
  zoneIds: employeeFields.zoneIds.default([]),
  roleId: roleIdSchema,
  login: loginSchema.optional(),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT_MESSAGE)
    .optional(),
  // La date de création d'un employé repris d'une autre source (l'outil d'import de la V1) ; absente, c'est maintenant.
  // Elle date la fiche (`employees.createdAt`, que le trombinoscope trie), pas le compte de connexion.
  createdAt: createdAtSchema.optional(),
})

export type CreateEmployeeDto = z.input<typeof createEmployeeSchema>
export type CreateEmployee = z.infer<typeof createEmployeeSchema>

// Le formulaire « Ajouter un employé » : le schéma de la création, sauf le téléphone, saisi sans son préfixe
// (`phoneSuffixSchema`). À l'envoi, `toCreateEmployeeDto` (page Employés) remet le numéro entier.
export const createEmployeeFormSchema = createEmployeeSchema.extend({
  phone: phoneSuffixSchema,
})

export type CreateEmployeeFormDto = z.input<typeof createEmployeeFormSchema>
export type CreateEmployeeForm = z.infer<typeof createEmployeeFormSchema>

// Vérifier qu'un identifiant est libre (le bouton « Vérifier » du formulaire d'ajout). Le résultat ne
// dit que l'email que l'identifiant donnerait : un identifiant pris est un refus (`Conflict`), pas une
// réponse.
export const checkLoginSchema = z.object({ login: loginSchema })

export type CheckLoginDto = z.input<typeof checkLoginSchema>

export const CheckLoginResultSchema = z.object({ email: z.string() })

export type CheckLoginResult = z.infer<typeof CheckLoginResultSchema>

// Modification partielle de la fiche : seuls les champs envoyés changent. Le grade, le mot de
// passe et la photo ont leurs propres actions. Au moins un champ est exigé.
export const updateEmployeeSchema = z
  .object(employeeFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateEmployeeDto = z.input<typeof updateEmployeeSchema>
export type UpdateEmployee = z.infer<typeof updateEmployeeSchema>

// Le formulaire « Modifier la fiche » de la page Employés : la fiche et le grade en **une seule
// saisie**, tous les champs préremplis (donc, contrairement à `updateEmployeeSchema`, obligatoires
// pour le nom, le prénom, le genre et le téléphone). À l'envoi il se découpe : les champs de la
// fiche vont à `update` (`employee:update`), le grade à `changeRole` (`account:assign-role`) — le
// serveur garde ses deux actions et leurs droits. Pas de secteurs ni de date de naissance, comme
// le formulaire d'ajout. `roleId` reste vide pour une fiche sans compte (pas de grade).
export const editEmployeeSchema = z.object({
  firstName: employeeFields.firstName,
  lastName: employeeFields.lastName,
  gender: employeeFields.gender,
  // Ce qui suit le préfixe, comme à l'ajout : `toProfileChanges` envoie le numéro entier.
  phone: phoneSuffixSchema,
  iban: employeeFields.iban,
  roleId: z.string().trim(),
})

export type EditEmployeeDto = z.input<typeof editEmployeeSchema>
export type EditEmployee = z.infer<typeof editEmployeeSchema>

// Action sur plusieurs employés (suppression), employé par employé : les ids traités, et pour chaque
// échec son id et sa raison (un message écrit pour l'utilisateur).
export const ManyEmployeesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type ManyEmployeesResult = z.infer<typeof ManyEmployeesResultSchema>

// Une suppression multiple vise de 1 à `DELETE_MANY_EMPLOYEES_MAX` employés, chacun une fois : un
// identifiant coché deux fois ne compte qu'une fois.
export const DELETE_MANY_EMPLOYEES_MAX = 100

export const deleteManyEmployeesSchema = z.object({
  ids: z
    .array(employeeIdSchema)
    .min(1, "Sélectionnez au moins un employé.")
    .max(
      DELETE_MANY_EMPLOYEES_MAX,
      `Pas plus de ${DELETE_MANY_EMPLOYEES_MAX} employés à la fois.`
    )
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyEmployeesDto = z.input<typeof deleteManyEmployeesSchema>

// ---------------------------------------------------------------------------------------------
// Suspension : un motif, un début, une fin facultative (vide : durée indéterminée), et l'historique
// dans la table `employee_suspensions`. Le début est le jour où la suspension commence : aujourd'hui
// (l'instant de l'appel, posé par le service) ou un jour passé, pour une décision déjà prise. Jamais
// dans le futur : le blocage du compte est immédiat et rien ne le déclencherait plus tard. Elle se
// lève avant l'heure par `lift`.

export const SUSPENSION_REASON_MAX_LENGTH = 500

// Une suspension en cours d'un employé, ou passée (l'historique).
export const EmployeeSuspensionSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  reason: z.string(),
  startedAt: z.coerce.date(),
  // Fin prévue, ou fin réelle quand la suspension a été levée plus tôt ; null : durée
  // indéterminée, jusqu'à ce qu'elle soit levée.
  endedAt: z.coerce.date().nullable(),
  // Elle court encore : sans fin, ou sa fin n'est pas atteinte.
  active: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type EmployeeSuspension = z.infer<typeof EmployeeSuspensionSchema>

export const EmployeeSuspensionsSchema = z.array(EmployeeSuspensionSchema)

const suspensionReasonSchema = z
  .string()
  .trim()
  .min(1, "Saisissez le motif de la suspension.")
  .max(
    SUSPENSION_REASON_MAX_LENGTH,
    `Motif trop long (${SUSPENSION_REASON_MAX_LENGTH} caractères au plus).`
  )

// Un instant : une date (appelant TypeScript) ou son écriture ISO (corps JSON).
const instantSchema = (message: string) =>
  z
    .union([z.date(), z.string().trim().min(1)], message)
    .pipe(z.coerce.date(message))

export const suspendEmployeeSchema = z.object({
  reason: suspensionReasonSchema,
  // Absent : la suspension commence à l'instant de l'appel.
  startedAt: instantSchema("Date de début invalide.")
    .refine(
      (startedAt) => startedAt <= new Date(),
      "Le début de la suspension ne peut pas être dans le futur."
    )
    .optional(),
  // Dans le futur, ou `null` : durée indéterminée. Jamais omis : une suspension sans fin se demande.
  endedAt: instantSchema("Date de fin invalide.")
    .refine(
      (endedAt) => endedAt > new Date(),
      "La fin de la suspension doit être dans le futur."
    )
    .nullable(),
})

export type SuspendEmployeeDto = z.input<typeof suspendEmployeeSchema>
export type SuspendEmployee = z.infer<typeof suspendEmployeeSchema>

// Le formulaire de la fenêtre « Suspendre » : des jours (`AAAA-MM-JJ`, ceux des sélecteurs de date,
// dans le fuseau de l'utilisateur) là où le DTO attend des instants. Le début est aujourd'hui ou un
// jour passé ; la fin, un jour compris (aujourd'hui ou plus tard), ou `indefinite` : durée
// indéterminée, la fin reste alors vide. À l'envoi, `toSuspendDto` (page Employés) le convertit.
export const suspendEmployeeFormSchema = z
  .object({
    reason: suspensionReasonSchema,
    startDate: z.string().min(1, "Choisissez la date de début."),
    indefinite: z.boolean(),
    endDate: z.string(),
  })
  .superRefine(({ startDate, indefinite, endDate }, ctx) => {
    const today = toIsoDate(new Date())
    if (!parseIsoDate(startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Date de début invalide.",
      })
    } else if (startDate > today) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Le début de la suspension ne peut pas être dans le futur.",
      })
    }
    if (indefinite) return
    if (endDate === "") {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Choisissez la date de fin, ou une durée indéterminée.",
      })
    } else if (!parseIsoDate(endDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Date de fin invalide.",
      })
    } else if (endDate < today) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "La fin de la suspension ne peut pas être passée.",
      })
    }
  })

export type SuspendEmployeeFormDto = z.input<typeof suspendEmployeeFormSchema>
export type SuspendEmployeeForm = z.infer<typeof suspendEmployeeFormSchema>

// Plusieurs employés, un même motif, un même début et une même fin : la sélection suit les règles
// de la suppression multiple (1 à `DELETE_MANY_EMPLOYEES_MAX`, doublons retirés).
export const suspendManyEmployeesSchema = deleteManyEmployeesSchema.extend(
  suspendEmployeeSchema.shape
)

export type SuspendManyEmployeesDto = z.input<typeof suspendManyEmployeesSchema>

// Lever la suspension de plusieurs employés : la sélection suit les règles de la suppression
// multiple (1 à `DELETE_MANY_EMPLOYEES_MAX`, doublons retirés), sans autre champ.
export const liftManyEmployeesSchema = deleteManyEmployeesSchema

export type LiftManyEmployeesDto = z.input<typeof liftManyEmployeesSchema>

// Déconnecter plusieurs employés de tous leurs appareils : la sélection suit les règles de la
// suppression multiple, sans autre champ.
export const revokeSessionsManyEmployeesSchema = deleteManyEmployeesSchema

export type RevokeSessionsManyEmployeesDto = z.input<
  typeof revokeSessionsManyEmployeesSchema
>

export const changeRoleSchema = z.object({ roleId: roleIdSchema })

export type ChangeRoleDto = z.input<typeof changeRoleSchema>

// Attribuer un même grade à plusieurs employés : la sélection suit les règles de la suppression
// multiple (1 à `DELETE_MANY_EMPLOYEES_MAX`, doublons retirés), plus le grade.
export const changeRoleManyEmployeesSchema = deleteManyEmployeesSchema.extend(
  changeRoleSchema.shape
)

export type ChangeRoleManyEmployeesDto = z.input<
  typeof changeRoleManyEmployeesSchema
>

// Affecter plusieurs employés aux mêmes zones : la sélection suit les règles de la suppression multiple (1 à
// `DELETE_MANY_EMPLOYEES_MAX`, doublons retirés), plus `zoneIds`, **obligatoire même vide** : c'est la nouvelle affectation de
// chacun (elle remplace l'actuelle), une liste vide la retire. Ne rien envoyer n'est pas « retirer ».
export const setZonesManyEmployeesSchema = deleteManyEmployeesSchema.extend({
  zoneIds: employeeFields.zoneIds,
})

export type SetZonesManyEmployeesDto = z.input<
  typeof setZonesManyEmployeesSchema
>

// `photoId` : un média déjà envoyé (`medias.id`) ; `null` retire la photo.
export const updatePhotoSchema = z.object({
  photoId: z.string().trim().min(1, "Fichier introuvable.").nullable(),
})

export type UpdatePhotoDto = z.input<typeof updatePhotoSchema>

// Recherche : chaque mot doit se retrouver dans le prénom, le nom, le téléphone ou l'IBAN.
// Filtres : `status` (`active` : comptes actifs, `suspended` : comptes suspendus ; absent : tous),
// `roleIds` (un ou plusieurs grades : l'employé a l'un d'eux ; `roleIds=a,b` en query string),
// `zoneIds` (une ou plusieurs zones : l'employé est affecté à l'une d'elles ; `zoneIds=a,b`),
// `sector`.
export const listEmployeesSchema = createCollectionQuerySchema({
  sortFields: EMPLOYEE_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    status: z.enum(EMPLOYEE_STATUSES, "Statut invalide.").optional(),
    roleIds: listParam("Grade invalide.").optional(),
    zoneIds: listParam("Zone invalide.").optional(),
    sector: z.string().trim().min(1, "Secteur invalide.").optional(),
  },
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListEmployeesQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListEmployeesDto = z.input<typeof listEmployeesSchema>
export type ListEmployeesQuery = z.infer<typeof listEmployeesSchema>

// ---------------------------------------------------------------------------------------------
// Trombinoscope : l'équipe de l'agence, telle que la voit tout employé connecté (cf.
// `decisions/trombinoscope.md`). Un membre ne porte que ce que la carte affiche : ni IBAN, ni date
// de naissance, ni secteurs, ni identifiant de connexion.

// Les tris du trombinoscope : par date de création (le défaut, le plus récent d'abord) ou par rang du grade (le rang 0,
// l'Admin, d'abord en ordre croissant, puis par nom).
export const TEAM_SORT_FIELDS = ["createdAt", "rank"] as const

export const TeamMemberSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  // Vide quand il n'est pas renseigné.
  phone: z.string(),
  // L'adresse signée de la photo ; null sans photo, ou si elle n'a pas pu être signée.
  photoUrl: z.string().nullable(),
  // Le grade : le rôle du compte, null pour une fiche sans compte ou un compte sans rôle.
  role: RoleSummarySchema.nullable(),
})

export type TeamMember = z.infer<typeof TeamMemberSchema>

export const TeamCollectionSchema = paginatedSchema(TeamMemberSchema)

// Recherche : chaque mot doit se retrouver dans le prénom, le nom ou le téléphone (jamais l'IBAN).
// Pas de filtre. Par défaut : la date de création, la plus récente d'abord (décroissant). Le sens par défaut suit le tri
// demandé : décroissant pour la date de création, croissant pour le rang (le plus haut rang d'abord).
export const listTeamSchema = createCollectionQuerySchema({
  sortFields: TEAM_SORT_FIELDS,
  defaultOrderBy: "createdAt",
})
  .extend({ orderDirection: z.enum(ORDER_DIRECTIONS).optional() })
  .transform((query) => ({
    ...query,
    orderDirection:
      query.orderDirection ?? (query.orderBy === "rank" ? "asc" : "desc"),
  }))

export type ListTeamDto = z.input<typeof listTeamSchema>
export type ListTeamQuery = z.infer<typeof listTeamSchema>

// Réponse de `POST /api/v1/employee` : le front la valide avec ce schéma.
export const CreateEmployeeResultSchema = z.object({
  employee: EmployeeSchema,
  // Le mot de passe généré, à montrer une seule fois ; null quand l'appelant a fourni le sien.
  temporaryPassword: z.string().nullable(),
})

export type CreateEmployeeResult = z.infer<typeof CreateEmployeeResultSchema>

export const ChangePasswordResultSchema = z.object({
  // Jamais choisi par l'administrateur : généré, à montrer une seule fois.
  temporaryPassword: z.string(),
})

export type ChangePasswordResult = z.infer<typeof ChangePasswordResultSchema>

// « Tout déconnecter » : le nombre de comptes dont les sessions ont été fermées.
export const RevokeAllSessionsResultSchema = z.object({
  count: z.number().int().nonnegative(),
})

export type RevokeAllSessionsResult = z.infer<
  typeof RevokeAllSessionsResultSchema
>
