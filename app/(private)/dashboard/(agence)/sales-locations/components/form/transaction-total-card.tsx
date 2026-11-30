"use client"

import { useId } from "react"

import { formatDollars } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/charges.utils"
import { TRANSACTION } from "@/constants/transaction"

// Le « Prix total » de l'étape 2, dans le même cadre or pâle que le « Prix détaillé » : le prix de base, la marge
// du type et les taxes cochées, sans le détail (il est au récapitulatif). Un aperçu qui suit la saisie : le
// serveur recalcule à l'enregistrement.
export function TransactionTotalCard({
  total,
}: {
  // `null` : pas encore de prix (aucun type choisi, ou prix vidé).
  total: number | null
}) {
  const labelId = useId()

  return (
    <div className="flex items-baseline justify-between gap-4 rounded-xl border border-tint/25 bg-tint/8 p-4">
      <span id={labelId} className="text-sm font-semibold text-foreground">
        {TRANSACTION.form.totalPrice}
      </span>
      <output
        aria-labelledby={labelId}
        className="text-[22px] leading-7 font-bold text-gold tabular-nums"
      >
        {total === null ? TRANSACTION.noValue : formatDollars(total)}
      </output>
    </div>
  )
}
