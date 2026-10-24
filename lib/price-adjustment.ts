// Le calcul d'une marge (type de transaction) ou d'une taxe sur un prix : un pourcentage entier
// ajouté au prix de base (`increase`, une taxe en est toujours une) ou retiré de celui-ci
// (`decrease`). Pur, sans dépendance : l'aperçu des formulaires et le simulateur de la page Charges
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
