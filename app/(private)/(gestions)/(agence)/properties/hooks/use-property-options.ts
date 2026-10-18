"use client"

import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

import { toOptions } from "../services/properties.utils"
import { useFetchPropertyTypeCollection } from "./use-fetch-property-type-collection"

// Les types dans leur ordre d'affichage. Une seule page : un menu n'est pas paginé, et l'agence
// n'a que quelques dizaines de types.
const TYPES_QUERY = {
  orderBy: "position",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListPropertyTypesDto

// Les choix de la liste déroulante « Type de propriété », prêts pour `SelectField`. `refetch`
// relance la liste si elle n'a pas pu se charger.
export function usePropertyOptions() {
  const types = useFetchPropertyTypeCollection(TYPES_QUERY)

  return {
    typeOptions: toOptions(types.data?.items ?? []),
    isPending: types.isPending,
    isError: types.isError,
    refetch: () => void types.refetch(),
  }
}
