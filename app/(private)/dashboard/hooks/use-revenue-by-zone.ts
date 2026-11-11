"use client"

import { useMemo, useState } from "react"

import { toZoneRevenue } from "../services/dashboard.utils"
import { useFetchRevenueByZone } from "./use-fetch-revenue-by-zone"

export type ZoneRevenueView = ReturnType<typeof toZoneRevenue>

// Le chiffre d'affaires par secteur et le choix des secteurs affichés. Aucun secteur coché = tous. Le choix est
// l'état local de la carte (comme l'onglet de la carte voisine) : changer de choix ne relance pas de requête, tous
// les secteurs arrivent ensemble.
export function useRevenueByZone() {
  const [zoneIds, setZoneIds] = useState<string[]>([])
  const query = useFetchRevenueByZone()
  const zones = query.data?.zones

  // Les choix du filtre : tous les secteurs, quels que soient ceux qui sont cochés.
  const options = useMemo(
    () =>
      (zones ?? []).map((zone) => ({ value: zone.zoneId, label: zone.name })),
    [zones]
  )
  const revenue = useMemo(
    () => (zones ? toZoneRevenue(zones, zoneIds) : undefined),
    [zones, zoneIds]
  )

  return {
    options,
    zoneIds,
    setZoneIds,
    revenue,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  }
}
