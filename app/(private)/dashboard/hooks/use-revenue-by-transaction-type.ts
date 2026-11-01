"use client"

import { useMemo, useState } from "react"

import type { TransactionCommercialMode } from "@/features/transaction-types/dto/schema"

import { toShares } from "../services/dashboard.utils"
import type { TransactionTypeRevenue } from "../types/dashboard"
import { useFetchRevenueByTransactionType } from "./use-fetch-revenue-by-transaction-type"

// Les types d'un mode, chacun avec sa part dans le CA de ce mode, et celui qui rapporte le plus (aucun
// quand le mode n'a rien rapporté ce mois-ci).
function modeRevenueFactory(
  types: TransactionTypeRevenue[],
  mode: TransactionCommercialMode
) {
  const items = toShares(types.filter((type) => type.commercialMode === mode))
  const leaderId = items.reduce<(typeof items)[number] | undefined>(
    (best, item) => (item.amount > (best?.amount ?? 0) ? item : best),
    undefined
  )?.transactionTypeId
  return { items, leaderId, isEmpty: leaderId === undefined }
}

export type ModeRevenue = ReturnType<typeof modeRevenueFactory>

// Le chiffre d'affaires du mois en cours, par type de transaction, séparé en locations et en ventes. Changer
// d'onglet ne relance pas de requête : les deux modes arrivent ensemble.
export function useRevenueByTransactionType() {
  const [mode, setMode] = useState<TransactionCommercialMode>("rental")
  const query = useFetchRevenueByTransactionType()

  const byMode = useMemo(
    () =>
      query.data
        ? {
            rental: modeRevenueFactory(query.data.types, "rental"),
            sale: modeRevenueFactory(query.data.types, "sale"),
          }
        : undefined,
    [query.data]
  )

  return {
    mode,
    setMode,
    byMode,
    isError: query.isError,
    refetch: query.refetch,
  }
}
