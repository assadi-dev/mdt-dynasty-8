import { TRANSACTION } from "@/constants/transaction"
import type {
  PropertyOption,
  PropertyOptionGroup,
} from "@/features/properties/dto/schema"
import type {
  CreateTransactionDto,
  Transaction,
  UpdateTransactionDto,
} from "@/features/transactions/dto/schema"

import type { TaxChoice, TransactionTypeChoice } from "../types/transaction"

const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const TIME_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
})

// « 06-10-2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire. Avec des tirets,
// comme la maquette `QJktN`.
export const formatSaleDate = (date: Date) =>
  DATE_FORMAT.format(date).replaceAll("/", "-")

// « 02:48 »
export const formatSaleTime = (date: Date) => TIME_FORMAT.format(date)

// « Supprimer cette location ou vente ? », « Supprimer 3 locations ou ventes ? »
export const toDeleteTitle = (
  count: number,
  texts: { deleteTitle: string; deleteManyTitle: string; plural: string }
) =>
  count > 1
    ? `${texts.deleteManyTitle} ${count} ${texts.plural} ?`
    : texts.deleteTitle

// Les raisons d'échec d'une action multiple, sans doublon : « Location ou vente introuvable. » ne s'écrit
// qu'une fois pour dix transactions.
export const toFailureReasons = (fail: { reason: string }[]) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Un id de la liste de choix vers son nom.
export const toOptions = (items: { id: string; name: string }[]) =>
  items.map(({ id, name }) => ({ value: id, label: name }))

// ---------------------------------------------------------------------------------------------------------------
// La modification reprend le formulaire de l'ajout. Ce que la transaction a enregistré (sa marge, ses taxes, son
// prix) y reste proposé tel quel, même si Marges et taxes a changé depuis.

// Une taxe enregistrée se choisit par son rang sur la transaction : deux taxes peuvent porter le même nom, et
// l'une peut ne plus exister dans Marges et taxes.
const RECORDED_TAX_PREFIX = "recorded:"
const toRecordedTaxId = (index: number) => `${RECORDED_TAX_PREFIX}${index}`

// Les taxes enregistrées d'abord, puis celles de Marges et taxes qui diffèrent d'elles (un autre nom, ou un autre
// taux : on peut remplacer l'une par l'autre).
export function toTaxChoices(
  recorded: Transaction["taxes"],
  current: readonly TaxChoice[]
): TaxChoice[] {
  return [
    ...recorded.map((tax, index) => ({
      ...tax,
      id: toRecordedTaxId(index),
      description: TRANSACTION.form.taxes.recorded,
    })),
    ...current.filter(
      (tax) =>
        !recorded.some(
          (item) =>
            item.name === tax.name &&
            item.type === tax.type &&
            item.value === tax.value
        )
    ),
  ]
}

// Les types de Marges et taxes, celui de la transaction remplacé par sa marge enregistrée (ajouté s'il n'est plus
// dans la liste).
export function toTypeChoices(
  transaction: Transaction,
  current: readonly TransactionTypeChoice[]
): TransactionTypeChoice[] {
  const recorded: TransactionTypeChoice = {
    ...transaction.margin,
    id: transaction.transactionTypeId,
    commercialMode: transaction.commercialMode,
  }
  return current.some(({ id }) => id === recorded.id)
    ? current.map((type) => (type.id === recorded.id ? recorded : type))
    : [...current, recorded]
}

// Le bien de la transaction, tel que la liste de choix le montre : toujours choisissable, même loué (par elle,
// souvent). Absent de la liste (hors ligne, supprimé, ou liste pas encore chargée), il n'a que ce que la
// transaction en sait, et son prix actuel est inconnu (`isListed: false`).
export function toRecordedProperty(
  transaction: Transaction,
  groups: readonly PropertyOptionGroup[] | undefined
): { property: PropertyOption; isListed: boolean } {
  const listed = groups
    ?.flatMap((group) => group.properties)
    .find(({ id }) => id === transaction.property.id)
  return {
    isListed: listed !== undefined,
    property: listed
      ? { ...listed, isAvailable: true }
      : {
          id: transaction.property.id,
          name: transaction.property.name,
          commercialMode: transaction.commercialMode,
          rentalPrice: transaction.basePrice,
          salePrice: transaction.basePrice,
          isAvailable: true,
          coverUrl: null,
        },
  }
}

// Les valeurs de départ du formulaire de modification.
export function toTransactionFormValues(
  transaction: Transaction
): CreateTransactionDto {
  return {
    clientId: transaction.client.id,
    propertyId: transaction.property.id,
    transactionTypeId: transaction.transactionTypeId,
    basePrice: transaction.basePrice,
    taxIds: transaction.taxes.map((_, index) => toRecordedTaxId(index)),
    status: transaction.status,
    keyCount: transaction.keyCount,
    keyNumber: transaction.keyNumber,
    invoiceNumber: transaction.invoiceNumber ?? "",
  }
}

// Ce que le formulaire envoie à la modification : les seuls champs changés (un collègue qui a changé un autre
// champ entre-temps n'est pas écrasé). Un objet vide : rien à enregistrer.
export function toTransactionChanges(
  transaction: Transaction,
  values: CreateTransactionDto
): UpdateTransactionDto {
  const changes: UpdateTransactionDto = {}
  if (values.clientId !== transaction.client.id) {
    changes.clientId = values.clientId
  }
  const isNewProperty = values.propertyId !== transaction.property.id
  const isNewType = values.transactionTypeId !== transaction.transactionTypeId
  if (isNewProperty) changes.propertyId = values.propertyId
  if (isNewType) changes.transactionTypeId = values.transactionTypeId

  // Avec un autre bien ou un autre type, le prix affiché part toujours : sans lui, le serveur pourrait reprendre
  // celui du bien à la place d'un prix négocié. Un ancien prix à 0 $ ne se renvoie pas.
  const { basePrice } = values
  if (
    typeof basePrice === "number" &&
    (basePrice !== transaction.basePrice ||
      ((isNewProperty || isNewType) && basePrice >= 1))
  ) {
    changes.basePrice = basePrice
  }

  const chosen = values.taxIds ?? []
  const keptTaxes = transaction.taxes.filter((_, index) =>
    chosen.includes(toRecordedTaxId(index))
  )
  const addedTaxIds = chosen.filter((id) => !id.startsWith(RECORDED_TAX_PREFIX))
  if (addedTaxIds.length > 0 || keptTaxes.length !== transaction.taxes.length) {
    changes.keptTaxes = keptTaxes
    changes.taxIds = addedTaxIds
  }

  if (values.status && values.status !== transaction.status) {
    changes.status = values.status
  }
  if (values.keyCount !== transaction.keyCount) {
    changes.keyCount = values.keyCount
  }
  const keyNumber = values.keyNumber.trim()
  if (keyNumber !== transaction.keyNumber) changes.keyNumber = keyNumber
  const invoiceNumber = values.invoiceNumber?.trim() ?? ""
  if (invoiceNumber !== (transaction.invoiceNumber ?? "")) {
    changes.invoiceNumber = invoiceNumber
  }
  return changes
}
