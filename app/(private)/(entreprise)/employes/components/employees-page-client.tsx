"use client"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { EMPLOYEE } from "@/constants/employee"

import { useEmployeesTable } from "../hooks/use-employees-table"
import { toFullName } from "../services/employees.utils"
import { EMPLOYEE_COLUMNS } from "./table/employee-columns"
import { EmployeesEmpty } from "./table/employees-empty"
import { GradeFilter } from "./table/grade-filter"

// La page Employés (maquette `I06FEl`) : le tableau partagé, branché sur `GET /api/v1/employees`.
// Recherche, filtre de grades, tri, page et colonnes affichées passent par `useEmployeesTable`. Les actions
// (ajouter, modifier, photo, supprimer) et le panneau de détail viendront ensuite.
export function EmployeesPageClient() {
  const list = useEmployeesTable()

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem>
        <DataTable
          label={EMPLOYEE.table.label}
          columns={EMPLOYEE_COLUMNS}
          data={list.employees}
          controls={list.controls}
          total={list.total}
          pageCount={list.pageCount}
          isLoading={list.isPending}
          isRefetching={list.isRefetching}
          isError={list.isError}
          onRetry={() => list.refetch()}
          empty={
            <EmployeesEmpty
              isFiltered={list.isFiltered}
              onReset={list.resetFilters}
            />
          }
          search={EMPLOYEE.search}
          filters={
            <GradeFilter value={list.roleIds} onValueChange={list.setRoleIds} />
          }
          selectable
          getRowLabel={toFullName}
        />
      </RevealItem>
    </Reveal>
  )
}
