"use client"

import { useMemo } from "react"

import { useFetchPropertyCategoryCollection } from "@/app/(private)/(agence)/properties/hooks/use-fetch-property-category-collection"
import { useFetchMarginCollection } from "@/app/(private)/(entreprise)/charges/hooks/use-fetch-margin-collection"
import { useFetchTaxCollection } from "@/app/(private)/(entreprise)/charges/hooks/use-fetch-tax-collection"
import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListTaxesDto } from "@/features/taxes/dto/schema"

import { CATEGORIES_QUERY, TYPES_QUERY } from "./use-sale-location-options"

// Les taxes dans l'ordre de leur création : c'est l'ordre des cases à cocher et des lignes du
// récapitulatif. Une seule page : l'agence n'en a que quelques-unes.
const TAXES_QUERY = {
  orderBy: "createdAt",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListTaxesDto

// Les listes de choix de la fenêtre d'ajout : les types de transaction (étape 2), les taxes (étape 1) et les
// catégories (le nom de la catégorie d'un bien dans la liste de l'étape 1). Les types et les catégories
// partagent leurs requêtes avec les filtres de la page, donc leur cache. Elles demandent
// `transaction-type:read`, `tax:read` et `property-category:read`. Des références stables tant que les
// listes ne changent pas.
export function useSaleLocationFormOptions() {
  const types = useFetchMarginCollection(TYPES_QUERY)
  const taxes = useFetchTaxCollection(TAXES_QUERY)
  const categories = useFetchPropertyCategoryCollection(CATEGORIES_QUERY)

  const typeItems = types.data?.items
  const taxItems = taxes.data?.items
  const categoryItems = categories.data?.items
  const transactionTypes = useMemo(() => typeItems ?? [], [typeItems])
  const taxList = useMemo(() => taxItems ?? [], [taxItems])
  // Une catégorie introuvable (liste pas chargée) donne un bien « sans catégorie » à l'écran.
  const categoryNames = useMemo(
    () => new Map((categoryItems ?? []).map(({ id, name }) => [id, name])),
    [categoryItems]
  )

  return {
    transactionTypes,
    taxes: taxList,
    categoryNames,
    isTypesPending: types.isPending,
    isTypesError: types.isError,
    isTaxesPending: taxes.isPending,
    isTaxesError: taxes.isError,
  }
}
