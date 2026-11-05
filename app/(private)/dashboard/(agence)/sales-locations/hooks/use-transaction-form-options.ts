"use client"

import { useMemo } from "react"

import { useFetchMarginCollection } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/hooks/use-fetch-margin-collection"
import { useFetchTaxCollection } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/hooks/use-fetch-tax-collection"
import { MAX_PAGE_SIZE } from "@/core/params"
import type { ListTaxesDto } from "@/features/taxes/dto/schema"

import { TYPES_QUERY } from "./use-transaction-options"

// Les taxes dans l'ordre de leur création : c'est l'ordre des cases à cocher et des lignes du
// récapitulatif. Une seule page : l'agence n'en a que quelques-unes.
const TAXES_QUERY = {
  orderBy: "createdAt",
  orderDirection: "asc",
  pageSize: MAX_PAGE_SIZE,
} satisfies ListTaxesDto

// Les listes de choix de la fenêtre d'ajout : les types de transaction (étape 2) et les taxes (étape 1). Les
// types partagent leur requête avec les filtres de la page, donc leur cache. Elles demandent
// `transaction-type:read` et `tax:read`. Des références stables tant que les listes ne changent pas. (Les biens
// viennent de leur propre route, groupés par type de propriété : `useFetchPropertyOptions`.)
export function useTransactionFormOptions() {
  const types = useFetchMarginCollection(TYPES_QUERY)
  const taxes = useFetchTaxCollection(TAXES_QUERY)

  const typeItems = types.data?.items
  const taxItems = taxes.data?.items
  const transactionTypes = useMemo(() => typeItems ?? [], [typeItems])
  const taxList = useMemo(() => taxItems ?? [], [taxItems])

  return {
    transactionTypes,
    taxes: taxList,
    isTypesPending: types.isPending,
    isTypesError: types.isError,
    isTaxesPending: taxes.isPending,
    isTaxesError: taxes.isError,
  }
}
