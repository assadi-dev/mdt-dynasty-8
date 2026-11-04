import type {
  PriceAdjustmentOperator,
  TaxValueType,
} from "@/lib/price-adjustment"

// Le signe d'un ajustement : « + » pour une augmentation (et pour toute taxe), « − » (le vrai signe
// moins, pas le trait d'union) pour une réduction.
export const OPERATOR_SIGN = {
  increase: "+",
  decrease: "−",
} as const satisfies Record<PriceAdjustmentOperator, string>

const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR")
const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 400 $ », « 1 200 $ »
export const formatDollars = (amount: number) =>
  `${NUMBER_FORMAT.format(amount)} $`

// « + 80 $ », « − 80 $ »
export const formatSignedDollars = (
  amount: number,
  operator: PriceAdjustmentOperator
) => `${OPERATOR_SIGN[operator]} ${formatDollars(amount)}`

// « 7 % »
export const formatPercent = (value: number) => `${value} %`

// La valeur d'une taxe selon son type : « 7 % » (pourcentage) ou « 500 $ » (montant fixe).
export const formatTaxValue = (tax: { value: number; type: TaxValueType }) =>
  tax.type === "fixed" ? formatDollars(tax.value) : formatPercent(tax.value)

// « + 10 % », « − 20 % »
export const formatSignedPercent = (
  value: number,
  operator: PriceAdjustmentOperator
) => `${OPERATOR_SIGN[operator]} ${formatPercent(value)}`

// « + 7 % » ou « + 500 $ » : la valeur d'une taxe avec son signe (une taxe s'ajoute toujours au prix).
export const formatSignedTaxValue = (tax: {
  value: number
  type: TaxValueType
}) =>
  tax.type === "fixed"
    ? formatSignedDollars(tax.value, "increase")
    : formatSignedPercent(tax.value, "increase")

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatChargeDate = (date: Date) => DATE_FORMAT.format(date)

// « Supprimer cette marge ? », « Supprimer 3 marges ? » : le titre de la confirmation de
// suppression, pour un élément comme pour plusieurs.
export const toDeleteTitle = (
  count: number,
  texts: { deleteTitle: string; deleteManyTitle: string },
  plural: string
) =>
  count > 1
    ? `${texts.deleteManyTitle} ${count} ${plural} ?`
    : texts.deleteTitle

// Les raisons d'échec d'une action multiple, sans doublon : « Marge introuvable. » ne s'écrit qu'une
// fois pour dix marges.
export const toFailureReasons = (fail: { reason: string }[]) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// « 6 marges », « 1 marge », « 0 marge » : le nombre et le mot, au singulier jusqu'à un élément.
export const toCountLabel = (
  total: number,
  words: { one: string; many: string }
) => `${total} ${total > 1 ? words.many : words.one}`
