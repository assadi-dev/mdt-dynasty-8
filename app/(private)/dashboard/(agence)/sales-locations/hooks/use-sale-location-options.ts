"use client"

import { useMemo } from "react"

import { useFetchPropertyCategoryCollection } from "@/app/(private)/dashboard/(entreprise)/manage-properties/hooks/use-fetch-property-category-collection"
import { useFetchMarginCollection } from "@/app/(private)/dashboard/(entreprise)/charges/hooks/use-fetch-margin-collection"
import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListPropertyCategoriesDto } from "@/features/property-categories/dto/schema"
import type { ListTransactionTypesDto } from "@/features/transaction-types/dto/schema"

import { toOptions } from "../services/sale-locations.utils"

// Les deux listes de choix du panneau « Filtres » (et du formulaire, qui partage leurs requêtes), de A à Z. Une seule page : une liste de choix n'est
// pas paginée, et l'agence n'a que quelques dizaines de catégories et six types de transaction.
const CATEGORIES_QUERY = {
  orderBy: "name",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListPropertyCategoriesDto
// Les types dans l'ordre de la V1 (celui de création) : « Location LS » avant « Ventes LS ».
export const TYPES_QUERY = {
  orderBy: "createdAt",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListTransactionTypesDto

// Les choix de « Catégorie » (celle du bien) et de « Type » (de transaction), lus dans l'API : ils
// demandent `property-category:read` et `transaction-type:read`. Des références stables tant que les
// listes ne changent pas.
export function useSaleLocationOptions() {
  const categories = useFetchPropertyCategoryCollection(CATEGORIES_QUERY)
  const types = useFetchMarginCollection(TYPES_QUERY)

  const categoryItems = categories.data?.items
  const typeItems = types.data?.items
  const categoryOptions = useMemo(
    () => toOptions(categoryItems ?? []),
    [categoryItems]
  )
  const typeOptions = useMemo(() => toOptions(typeItems ?? []), [typeItems])

  return {
    categoryOptions,
    typeOptions,
    isPending: categories.isPending || types.isPending,
  }
}
