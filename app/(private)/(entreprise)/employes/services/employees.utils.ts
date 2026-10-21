import type { Employee } from "@/features/employees/dto/schema"

// « Nom Prénom », l'ordre de la page Employés (maquette `I06FEl`).
export const toFullName = ({ lastName, firstName }: Employee) =>
  `${lastName} ${firstName}`

// Le monogramme de l'avatar, dans le même ordre que le nom affiché.
export const toInitials = ({ lastName, firstName }: Employee) =>
  `${lastName.charAt(0)}${firstName.charAt(0)}`.toUpperCase()

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatEmployeeDate = (date: Date) => DATE_FORMAT.format(date)
