"use client"

import { useMemo } from "react"

import { Forbidden } from "@/core/http/http-errors"
import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListZonesDto } from "@/features/zones/dto/schema"

import { useFetchZoneCollection } from "./use-fetch-zone-collection"

// Les secteurs par ordre alphabétique, en une seule page : l'agence n'en a que quelques-uns.
const ZONES_QUERY = {
  orderBy: "name",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListZonesDto

export type ZoneOption = { value: string; label: string }

// Les choix du champ « Secteur » d'une marge et du filtre « Secteur » du tableau : les secteurs dans l'ordre du
// nom. Ils demandent `zone:read` : sans ce droit (`isForbidden`), ni le champ ni le filtre ne sont proposés
// plutôt que d'afficher une erreur à chaque ouverture. Même requête que la liste de choix de l'affectation d'un
// employé : le cache est partagé. Une référence stable tant que la liste ne change pas.
export function useZoneOptions() {
  const zones = useFetchZoneCollection(ZONES_QUERY, {
    skipRetryWhenForbidden: true,
  })
  const items = zones.data?.items
  const options = useMemo<ZoneOption[]>(
    () => (items ?? []).map((zone) => ({ value: zone.id, label: zone.name })),
    [items]
  )

  return {
    options,
    isPending: zones.isPending,
    isError: zones.isError,
    isForbidden: zones.error instanceof Forbidden,
  }
}
