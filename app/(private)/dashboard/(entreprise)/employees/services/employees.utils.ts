import { EMPLOYEE } from "@/constants/employee"
import {
  EMPLOYEE_GENDERS,
  type CreateEmployeeDto,
  type CreateEmployeeForm,
  type Employee,
  type EmployeeGrade,
  type EmployeeZone,
  type EditEmployeeDto,
  type SuspendEmployeeDto,
  type SuspendEmployeeForm,
  type SuspendEmployeeFormDto,
  type UpdateEmployeeDto,
} from "@/features/employees/dto/schema"
import { toFullName } from "@/lib/full-name"
import { parseIsoDate, toIsoDate } from "@/lib/iso-date"
import { toPhone, toPhoneSuffix } from "@/lib/phone"

import type { EmployeeAccountTarget } from "../types/employee"

// Un choix de grade du formulaire : « Stagiaire · Rang 06 ».
export const toGradeLabel = ({ name, level }: EmployeeGrade) =>
  `${name} · ${EMPLOYEE.form.level} ${String(level).padStart(2, "0")}`

// « Supprimer cet employé ? », « Supprimer 3 employés ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${EMPLOYEE.dialog.deleteManyTitle} ${count} employés ?`
    : EMPLOYEE.dialog.deleteTitle

// Le grade est le rôle du compte : « Attribuer un grade » n'a de sens que pour une fiche qui en a un.
export const hasAccount = (employee: Employee) => employee.account !== null

// Un compte actif peut être suspendu ; un compte suspendu (suspension en cours) peut être rouvert. Une
// fiche sans compte n'a ni l'un ni l'autre. C'est ce qui décide des actions « Suspendre » et « Lever
// la suspension » d'une ligne et de la barre de sélection (qui ne reçoit que les employés concernés).
export const isSuspendable = (employee: Employee) =>
  employee.account !== null && !employee.account.suspended

export const isLiftable = (employee: Employee) =>
  employee.account?.suspended === true

// « Suspendre l'employé », « Suspendre 3 employés »
export const toSuspendTitle = (count: number) =>
  count > 1
    ? `${EMPLOYEE.suspend.titleMany} ${count} employés`
    : EMPLOYEE.suspend.title

// « Lever la suspension ? », « Lever la suspension de 3 employés ? »
export const toLiftTitle = (count: number) =>
  count > 1
    ? `${EMPLOYEE.lift.titleMany} ${count} employés ?`
    : EMPLOYEE.lift.title

const SUSPEND_LISTED_NAMES = 3

// « Dominic Weston », « Dominic Weston et Marc Dupont », « Dominic Weston, Marc Dupont, Léa Martin
// et 2 autres » : les noms des employés visés, résumés au-delà de `SUSPEND_LISTED_NAMES`.
export function toNamesSummary(employees: EmployeeAccountTarget[]) {
  const names = employees.slice(0, SUSPEND_LISTED_NAMES).map(toFullName)
  const hidden = employees.length - names.length
  if (hidden > 0) {
    const others = hidden > 1 ? EMPLOYEE.suspend.others : EMPLOYEE.suspend.other
    return `${names.join(", ")} ${EMPLOYEE.suspend.and} ${hidden} ${others}`
  }
  const last = names.pop()
  return names.length > 0
    ? `${names.join(", ")} ${EMPLOYEE.suspend.and} ${last}`
    : (last ?? "")
}

// Les deux genres, dans l'ordre du formulaire.
export const GENDER_OPTIONS = EMPLOYEE_GENDERS.map((gender) => ({
  value: gender,
  label: EMPLOYEE.gender[gender],
}))

// Ce que le formulaire « Ajouter un employé » envoie : ce qu'il a validé, avec le numéro de téléphone
// complété de son préfixe (« 1728 » → « 555-1728 »). Le formulaire ne saisit que ce qui suit le préfixe.
export const toCreateEmployeeDto = (
  values: CreateEmployeeForm
): CreateEmployeeDto => ({ ...values, phone: toPhone(values.phone) })

// Les valeurs de départ du formulaire « Modifier la fiche » : la fiche de l'employé et l'identifiant
// de son grade (vide pour une fiche sans compte). Le téléphone n'y est que ce qui suit le préfixe (le
// préfixe est affiché à part) ; un numéro qui n'est pas au format 555-XXXX donne un champ vide.
export const toEditEmployeeDefaults = (
  employee: Employee
): EditEmployeeDto => ({
  lastName: employee.lastName,
  firstName: employee.firstName,
  gender: employee.gender,
  phone: toPhoneSuffix(employee.phone),
  iban: employee.iban,
  roleId: employee.account?.role?.id ?? "",
})

const PROFILE_FIELDS = [
  "lastName",
  "firstName",
  "gender",
  "phone",
  "iban",
] as const

// Les champs de la fiche saisis qui diffèrent de ceux de départ : ce que `PATCH /employee/[id]`
// reçoit (seuls les champs modifiés partent). `undefined` quand rien n'a changé : le serveur refuse
// une modification vide. Le téléphone saisi (sans préfixe) part en numéro entier, « 555-XXXX ».
export function toProfileChanges(
  values: Omit<EditEmployeeDto, "roleId">,
  initial: Omit<EditEmployeeDto, "roleId">
) {
  const changes: UpdateEmployeeDto = {}
  for (const field of PROFILE_FIELDS) {
    if (values[field] !== initial[field]) {
      const value = field === "phone" ? toPhone(values.phone) : values[field]
      Object.assign(changes, { [field]: value })
    }
  }
  return Object.keys(changes).length > 0 ? changes : undefined
}

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// L'affectation d'un employé en une ligne : « Nord, Sud » (dans l'ordre des zones), vide quand il n'est affecté
// à aucune (l'appelant écrit alors `EMPLOYEE.noZone`).
export const formatEmployeeZones = (zones: readonly EmployeeZone[]) =>
  zones.map((zone) => zone.name).join(", ")

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatEmployeeDate = (date: Date) => DATE_FORMAT.format(date)

// Les valeurs de départ de la fenêtre « Suspendre » : elle commence aujourd'hui, la fin reste à
// choisir (une durée indéterminée se demande, elle n'est jamais le défaut).
export const toSuspendDefaults = (
  now: Date = new Date()
): SuspendEmployeeFormDto => ({
  reason: "",
  startDate: toIsoDate(now),
  indefinite: false,
  endDate: "",
})

// Jusqu'où les sélecteurs de date de la fenêtre « Suspendre » vont : le début, d'un an en arrière à
// aujourd'hui (jamais le futur : le blocage est immédiat) ; la fin, d'aujourd'hui à cinq ans.
const SUSPEND_START_YEARS_BACK = 1
const SUSPEND_END_YEARS_AHEAD = 5

export function suspendDatePickerBounds(now: Date = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return {
    start: {
      minDate: new Date(
        today.getFullYear() - SUSPEND_START_YEARS_BACK,
        today.getMonth(),
        today.getDate()
      ),
      maxDate: today,
    },
    end: {
      minDate: today,
      maxDate: new Date(
        today.getFullYear() + SUSPEND_END_YEARS_AHEAD,
        today.getMonth(),
        today.getDate()
      ),
    },
  }
}

// Ce que reçoit `POST /employee/[id]/suspend` : les jours saisis, convertis en instants dans le fuseau
// de l'utilisateur (celui de son calendrier).
//  - début : aujourd'hui, absent (le serveur date la suspension à l'instant de l'appel, sans écart
//    d'horloge) ; un jour passé, son premier instant (minuit) ;
//  - fin : le jour choisi est compris, donc le premier instant du lendemain ; `null` pour une
//    durée indéterminée.
export function toSuspendDto(
  { reason, startDate, indefinite, endDate }: SuspendEmployeeForm,
  now: Date = new Date()
): SuspendEmployeeDto {
  const start = parseIsoDate(startDate)
  const end = indefinite ? undefined : parseIsoDate(endDate)
  return {
    reason,
    ...(start && startDate !== toIsoDate(now) && { startedAt: start }),
    endedAt: end
      ? new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
      : null,
  }
}
