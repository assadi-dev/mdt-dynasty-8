"use client"

import { useMemo, useState } from "react"

import { formatMonth, toShares } from "../services/dashboard.utils"
import { useFetchRevenueByZone } from "./use-fetch-revenue-by-zone"

const currentMonth = () => new Date().getMonth() + 1

// Le chiffre d'affaires par zone du mois choisi (le mois en cours au départ). Les mois proposés vont de
// janvier au mois en cours : les suivants n'ont encore rien rapporté.
export function useRevenueByZone() {
  const [month, setMonth] = useState(currentMonth)
  const query = useFetchRevenueByZone(month)

  const monthOptions = useMemo(
    () =>
      Array.from({ length: currentMonth() }, (_, index) => ({
        value: index + 1,
        label: formatMonth(index + 1),
      })),
    []
  )

  const zones = useMemo(
    () => (query.data ? toShares(query.data.zones) : undefined),
    [query.data]
  )
  // La zone qui rapporte le plus (aucune quand le mois n'a rien rapporté).
  const leaderKey = zones?.reduce<(typeof zones)[number] | undefined>(
    (best, zone) => (zone.amount > (best?.amount ?? 0) ? zone : best),
    undefined
  )?.key

  return {
    month,
    setMonth,
    monthOptions,
    zones,
    leaderKey,
    isEmpty: zones !== undefined && leaderKey === undefined,
    isPending: query.isPending,
    isError: query.isError,
    // Un autre mois se charge : les barres affichées sont celles du précédent.
    isPlaceholder: query.isPlaceholderData,
    refetch: query.refetch,
  }
}
