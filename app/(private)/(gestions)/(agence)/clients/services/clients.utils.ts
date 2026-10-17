import { CLIENT } from "@/constants/client"
import { CLIENT_GENDERS, type Client } from "@/features/clients/dto/schema"

type ClientName = Pick<Client, "lastName" | "firstName">

// « Dupont Jean » : l'ordre Nom Prénom de l'ancienne page, celui du tri par défaut.
export const toFullName = ({ lastName, firstName }: ClientName) =>
  `${lastName} ${firstName}`

// « DJ » : les initiales du médaillon.
export const toInitials = ({ lastName, firstName }: ClientName) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

// « 12 sept. 2026 », dans le fuseau du lecteur (c'est un horodatage, pas une date calendaire).
export const toShortDate = (date: Date) =>
  date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })

export const toResultsLabel = (count: number) =>
  `${count} ${count > 1 ? CLIENT.count.many : CLIENT.count.one}`

// « Supprimer ce client ? », « Supprimer 3 clients ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${CLIENT.dialog.deleteManyTitle} ${count} ${CLIENT.count.many} ?`
    : CLIENT.dialog.deleteTitle

export const GENDER_OPTIONS = CLIENT_GENDERS.map((value) => ({
  value,
  label: CLIENT.gender[value],
}))

// Les valeurs « toutes » des listes de filtre : une liste déroulante ne porte que des textes.
export const ALL = "all"

export const GENDER_FILTER_OPTIONS = [
  { value: ALL, label: CLIENT.filter.allGenders },
  ...GENDER_OPTIONS,
]

export const STATUS_FILTER_OPTIONS = [
  { value: ALL, label: CLIENT.filter.allStatuses },
  { value: "alive", label: CLIENT.status.alive },
  { value: "dead", label: CLIENT.status.dead },
]
