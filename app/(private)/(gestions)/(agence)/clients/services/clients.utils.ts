import { CLIENT } from "@/constants/client"
import { CLIENT_GENDERS, type Client } from "@/features/clients/dto/schema"

type ClientName = Pick<Client, "lastName" | "firstName">

// « Malick Drake » : Prénom Nom, comme sur les cartes de la maquette.
export const toFullName = ({ lastName, firstName }: ClientName) =>
  `${firstName} ${lastName}`

// « MD » : les initiales du médaillon, première lettre du prénom puis du nom.
export const toInitials = ({ lastName, firstName }: ClientName) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

// « 0 contrats », « 1 contrat », « 3 contrats » : seul 1 prend le singulier, comme la maquette.
export const toContractsLabel = (count: number) =>
  `${count} ${count === 1 ? CLIENT.card.contractOne : CLIENT.card.contractMany}`

// « 0 documents », « 1 document », « 4 documents » : même règle que les contrats.
export const toDocumentsLabel = (count: number) =>
  `${count} ${count === 1 ? CLIENT.card.documentOne : CLIENT.card.documentMany}`

// « 1 client sélectionné », « 3 clients sélectionnés » : la sélection d'une action groupée.
export const toSelectedLabel = (count: number) =>
  `${count} ${count === 1 ? CLIENT.dialog.selectedOne : CLIENT.dialog.selectedMany}`

// « Supprimer ce client ? », « Supprimer 3 clients ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${CLIENT.dialog.deleteManyTitle} ${count} clients ?`
    : CLIENT.dialog.deleteTitle

export const GENDER_OPTIONS = CLIENT_GENDERS.map((value) => ({
  value,
  label: CLIENT.gender[value],
}))
