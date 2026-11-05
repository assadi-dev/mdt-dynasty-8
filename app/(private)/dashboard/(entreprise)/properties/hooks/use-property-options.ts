"use client"

import { useMemo } from "react"

import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListPropertyCategoriesDto } from "@/features/property-categories/dto/schema"
import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

import { toOptions } from "../services/properties.utils"
import { useFetchPropertyCategoryCollection } from "./use-fetch-property-category-collection"
import { useFetchPropertyTypeCollection } from "./use-fetch-property-type-collection"

// Les types et les catégories de A à Z (l'ordre d'affichage des types est géré ailleurs). Une seule page : une
// liste de choix n'est pas paginée, et l'agence n'a que quelques dizaines de types et de catégories.
const TYPES_QUERY = {
  orderBy: "name",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListPropertyTypesDto
const CATEGORIES_QUERY = {
  orderBy: "name",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListPropertyCategoriesDto

// Les choix des deux listes du formulaire d'un bien (type de propriété, catégorie), prêts pour
// `ComboboxField`. `isError` dès qu'une des deux listes n'a pas pu se charger ; `refetch` relance
// celles qui ont échoué.
export function usePropertyOptions() {
  const types = useFetchPropertyTypeCollection(TYPES_QUERY)
  const categories = useFetchPropertyCategoryCollection(CATEGORIES_QUERY)

  // Des références stables tant que les listes ne changent pas : la page en tire les colonnes du tableau, que
  // TanStack Table ne doit pas voir changer à chaque rendu (les cellules, interrupteurs compris, seraient
  // remontées et perdraient leur focus).
  const typeItems = types.data?.items
  const categoryItems = categories.data?.items
  const typeOptions = useMemo(() => toOptions(typeItems ?? []), [typeItems])
  const categoryOptions = useMemo(
    () => toOptions(categoryItems ?? []),
    [categoryItems]
  )

  return {
    typeOptions,
    categoryOptions,
    isPending: types.isPending || categories.isPending,
    isError: types.isError || categories.isError,
    refetch: () => {
      if (types.isError) void types.refetch()
      if (categories.isError) void categories.refetch()
    },
  }
}
