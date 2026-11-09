"use client"

import { useMemo } from "react"

import type { MultiComboboxFieldOption } from "@/components/shared/Inputs/multi-combobox-field"
import { Forbidden } from "@/core/http/http-errors"
import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListZonesDto, Zone } from "@/features/zones/dto/schema"

import { useFetchZoneCollection } from "./use-fetch-zone-collection"

// Les zones par ordre alphabétique, en une seule page : l'agence n'en a que quelques-unes.
const ZONES_QUERY = {
  orderBy: "name",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListZonesDto

const toOption = (zone: Zone): MultiComboboxFieldOption => ({
  value: zone.id,
  label: zone.name,
  description: zone.description,
})

// Les choix du champ « Affectation » des formulaires d'employé : les zones, dans l'ordre du nom. Elles
// demandent `zone:read` : sans ce droit (`isForbidden`), le champ n'est pas proposé plutôt que d'afficher une
// erreur à chaque ouverture. Une référence stable tant que la liste ne change pas.
export function useEmployeeZoneOptions() {
  const zones = useFetchZoneCollection(ZONES_QUERY)
  const items = zones.data?.items
  const options = useMemo(() => (items ?? []).map(toOption), [items])

  return {
    options,
    isPending: zones.isPending,
    isError: zones.isError,
    isForbidden: zones.error instanceof Forbidden,
  }
}
