// Le calcul d'une marge (type de transaction) ou d'une taxe sur un prix : un pourcentage entier
// ajouté au prix de base (`increase`, une taxe en est toujours une) ou retiré de celui-ci
// (`decrease`). Pur, sans dépendance : l'aperçu des formulaires et le simulateur de la page Marges et taxes
// l'appellent, et la page Locations - Ventes le fera pour le prix d'une transaction
// (cf. `decisions/types-de-transaction.md`).
export type PriceAdjustmentOperator = "increase" | "decrease"

// Le montant de l'ajustement : `value` % du prix de base, **arrondi au dollar** (les prix des biens
// sont des entiers). On multiplie avant de diviser (`(base * value) / 100`, pas `(value / 100) *
// base`) pour limiter les écarts des nombres à virgule flottante.
export function adjustmentAmount(base: number, value: number) {
  return Math.round((base * value) / 100)
}

// Le prix une fois la marge ou la taxe appliquée : `base + sign * montant`, `sign` valant 1 pour
// `increase` et -1 pour `decrease`. Un taux borné à 0–100 ne rend jamais un prix négatif.
export function adjustPrice(
  base: number,
  value: number,
  operator: PriceAdjustmentOperator
) {
  const sign = operator === "increase" ? 1 : -1
  return base + sign * adjustmentAmount(base, value)
}

// « 400 − (400 × 20) ÷ 100 = 320 » : le calcul, écrit comme la fiche de décisions le pose.
export function toAdjustmentFormula(
  base: number,
  value: number,
  operator: PriceAdjustmentOperator
) {
  const sign = operator === "increase" ? "+" : "−"
  return `${base} ${sign} (${base} × ${value}) ÷ 100 = ${adjustPrice(base, value, operator)}`
}

// Ce que la valeur d'une taxe exprime : un montant en dollars ajouté tel quel au prix (`fixed`), ou un
// pourcentage entier du prix (`percent`). Une marge, elle, est toujours un pourcentage.
export type TaxValueType = "fixed" | "percent"

// Le montant d'une taxe sur un prix : le montant fixe tel quel, ou `value` % du prix (arrondi au dollar). Sans
// `type`, la taxe est un pourcentage : c'est le cas des taxes figées dans les transactions enregistrées avant que
// les taxes aient un type.
export function taxAmount(
  base: number,
  tax: { value: number; type?: TaxValueType }
) {
  return tax.type === "fixed" ? tax.value : adjustmentAmount(base, tax.value)
}

// « 400 + 500 = 900 » : le calcul d'une taxe fixe, écrit comme celui d'un pourcentage.
export function toFixedFormula(base: number, amount: number) {
  return `${base} + ${amount} = ${base + amount}`
}

// Ce qu'une transaction commercialise : une location ou une vente (le `commercialMode` d'un type de
// transaction). Un bien, lui, peut proposer les deux (`both`).
export type TransactionCommercialMode = "rental" | "sale"

// Le prix de base d'une transaction : le loyer du bien pour une location, son prix de vente pour une
// vente. Le formulaire d'une location / vente l'affiche dès que le bien et le type sont choisis.
export function basePriceFor(
  property: { rentalPrice: number; salePrice: number },
  mode: TransactionCommercialMode
) {
  return mode === "rental" ? property.rentalPrice : property.salePrice
}

// Le bien se commercialise-t-il ainsi ? Un bien en `both` accepte les deux ; les autres, seulement le
// leur (un bien en location seule n'a pas de prix de vente).
export function offersCommercialMode(
  propertyMode: TransactionCommercialMode | "both",
  mode: TransactionCommercialMode
) {
  return propertyMode === "both" || propertyMode === mode
}

// Le détail du prix d'une location ou d'une vente : la marge s'applique au prix de base, puis chaque taxe
// s'ajoute au prix **après marge** (cf. `maquette/decisions/bo-locations-ventes.md`) : un pourcentage se calcule
// sur ce sous-total (jamais sur le total ni sur une autre taxe), un montant fixe s'ajoute tel quel. Montants
// arrondis au dollar, un par un : le total est la somme de ce que le récapitulatif affiche.
export type PriceBreakdown = {
  base: number
  // Le montant de la marge, signé (négatif pour une réduction).
  marginAmount: number
  // Le prix après marge, sur lequel les taxes se calculent.
  subtotal: number
  // Le montant de chaque taxe, dans l'ordre de la liste reçue.
  taxAmounts: number[]
  total: number
}

export function priceBreakdown(
  base: number,
  margin: { value: number; operator: PriceAdjustmentOperator },
  taxes: readonly { value: number; type?: TaxValueType }[]
): PriceBreakdown {
  const subtotal = adjustPrice(base, margin.value, margin.operator)
  const taxAmounts = taxes.map((tax) => taxAmount(subtotal, tax))
  return {
    base,
    marginAmount: subtotal - base,
    subtotal,
    taxAmounts,
    total: taxAmounts.reduce((sum, amount) => sum + amount, subtotal),
  }
}
