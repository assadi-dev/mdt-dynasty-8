import { EMPLOYEE } from "@/constants/employee"
import {
  EMPLOYEE_GENDERS,
  type Employee,
  type EmployeeGrade,
  type EditEmployeeDto,
  type UpdateEmployeeDto,
} from "@/features/employees/dto/schema"

// Un choix de grade du formulaire : « Stagiaire · Rang 06 ».
export const toGradeLabel = ({ name, level }: EmployeeGrade) =>
  `${name} · ${EMPLOYEE.form.level} ${String(level).padStart(2, "0")}`

// « Supprimer cet employé ? », « Supprimer 3 employés ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${EMPLOYEE.dialog.deleteManyTitle} ${count} employés ?`
    : EMPLOYEE.dialog.deleteTitle

// Les deux genres, dans l'ordre du formulaire.
export const GENDER_OPTIONS = EMPLOYEE_GENDERS.map((gender) => ({
  value: gender,
  label: EMPLOYEE.gender[gender],
}))

// Les valeurs de départ du formulaire « Modifier la fiche » : la fiche de l'employé et l'identifiant
// de son grade (vide pour une fiche sans compte).
export const toEditEmployeeDefaults = (
  employee: Employee
): EditEmployeeDto => ({
  lastName: employee.lastName,
  firstName: employee.firstName,
  gender: employee.gender,
  phone: employee.phone,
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
// une modification vide.
export function toProfileChanges(
  values: Omit<EditEmployeeDto, "roleId">,
  initial: Omit<EditEmployeeDto, "roleId">
) {
  const changes: UpdateEmployeeDto = {}
  for (const field of PROFILE_FIELDS) {
    if (values[field] !== initial[field]) {
      Object.assign(changes, { [field]: values[field] })
    }
  }
  return Object.keys(changes).length > 0 ? changes : undefined
}

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatEmployeeDate = (date: Date) => DATE_FORMAT.format(date)
