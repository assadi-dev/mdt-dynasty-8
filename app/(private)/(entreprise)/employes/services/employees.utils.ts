import { EMPLOYEE } from "@/constants/employee"
import {
  EMPLOYEE_GENDERS,
  type Employee,
  type EmployeeGrade,
} from "@/features/employees/dto/schema"

// « Nom Prénom », l'ordre de la page Employés (maquette `I06FEl`).
export const toFullName = ({ lastName, firstName }: Employee) =>
  `${lastName} ${firstName}`

// Le monogramme de l'avatar, dans le même ordre que le nom affiché.
export const toInitials = ({ lastName, firstName }: Employee) =>
  `${lastName.charAt(0)}${firstName.charAt(0)}`.toUpperCase()

// Un choix de grade du formulaire : « Stagiaire · Rang 06 ».
export const toGradeLabel = ({ name, level }: EmployeeGrade) =>
  `${name} · ${EMPLOYEE.form.level} ${String(level).padStart(2, "0")}`

// Les deux genres, dans l'ordre du formulaire.
export const GENDER_OPTIONS = EMPLOYEE_GENDERS.map((gender) => ({
  value: gender,
  label: EMPLOYEE.gender[gender],
}))

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatEmployeeDate = (date: Date) => DATE_FORMAT.format(date)
