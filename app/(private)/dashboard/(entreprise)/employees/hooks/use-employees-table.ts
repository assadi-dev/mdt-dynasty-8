"use client"

import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs"
import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  EMPLOYEE_SORT_FIELDS,
  EMPLOYEE_STATUSES,
  type Employee,
  type EmployeeStatus,
} from "@/features/employees/dto/schema"

import { useFetchEmployeeCollection } from "./use-fetch-employee-collection"

// « 15 par page » (maquette), puis 30 et 60.
export const EMPLOYEE_PAGE_SIZES = [15, 30, 60] as const

// Les filtres, au format de l'API : « Statut » (`?status=suspended`), « Grade », un ou plusieurs
// rôles (`?roleIds=a,b`), et « Zone », une ou plusieurs zones (`?zoneIds=a,b`).
const FILTERS = {
  status: parseAsStringLiteral(EMPLOYEE_STATUSES),
  roleIds: parseAsArrayOf(parseAsString, ","),
  zoneIds: parseAsArrayOf(parseAsString, ","),
}

// Les derniers ajoutés d'abord, tant que l'utilisateur ne trie pas une autre colonne. « Ajouté le »
// reste affichée (elle porte la flèche du tri par défaut) ; « Modifié le » est masquée au premier
// affichage et se montre par « Colonnes ».
const OPTIONS = {
  sortFields: EMPLOYEE_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: EMPLOYEE_PAGE_SIZES,
  defaultPageSize: 15,
  initialColumnVisibility: { updatedAt: false },
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof EMPLOYEE_SORT_FIELDS)[number],
  typeof FILTERS
>

// Références stables : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la
// requête charge, et TanStack Table recalculerait ses lignes.
const NO_EMPLOYEES: Employee[] = []
const NO_ROLES: string[] = []
const NO_ZONES: string[] = []

// Le tableau des employés : son état d'URL (page, taille, recherche, tri, grades) donne la
// requête de la page affichée (cf. `convention-requetes.md` §6).
export function useEmployeesTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchEmployeeCollection(table.query)
  const employees = data?.items ?? NO_EMPLOYEES

  // Les employés cochés, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return employees.filter((employee) => ids.has(employee.id))
  }, [employees, selectedIds])

  return {
    employees,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri, une autre recherche ou un autre filtre charge : les lignes
    // affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    // Le statut du compte ; `null` : tous les employés.
    status: table.filters.status,
    setStatus: (next: EmployeeStatus | null) =>
      table.setFilters({ status: next }),

    // Les grades cochés ; aucun : tous les employés.
    roleIds: table.filters.roleIds ?? NO_ROLES,
    setRoleIds: (next: string[]) =>
      table.setFilters({ roleIds: next.length > 0 ? next : null }),

    // Les zones cochées (l'employé est affecté à l'une d'elles) ; aucune : tous les employés.
    zoneIds: table.filters.zoneIds ?? NO_ZONES,
    setZoneIds: (next: string[]) =>
      table.setFilters({ zoneIds: next.length > 0 ? next : null }),

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
