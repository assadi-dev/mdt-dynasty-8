"use client"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { EMPLOYEE } from "@/constants/employee"

import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import { useEmployeesTable } from "../hooks/use-employees-table"
import { toFullName } from "../services/employees.utils"
import type { EmployeeAbilities } from "../types/employee"
import { RemoveEmployeesAction } from "./selection-actions/remove-employees-action"
import { SuspendEmployeesAction } from "./selection-actions/suspend-employees-action"
import { EMPLOYEE_COLUMNS } from "./table/employee-columns"
import { EmployeesEmpty } from "./table/employees-empty"
import { GradeFilter } from "./table/grade-filter"

// La page Employés (maquette `I06FEl`) : le tableau partagé, branché sur `GET /api/v1/employees`.
// Recherche, filtre de grades, tri, page, colonnes affichées et sélection passent par
// `useEmployeesTable`. Cocher des lignes ouvre la barre d'actions groupées (« Suspendre »,
// « Supprimer », pas encore branchées) ; les cases n'apparaissent que si l'une des deux est
// permise. Les actions d'une ligne et le panneau de détail viendront ensuite.
export function EmployeesPageClient({
  abilities,
}: {
  abilities: EmployeeAbilities
}) {
  const list = useEmployeesTable()
  const actions = useEmployeesSelectionActions()

  const canSelect = abilities.canSuspend || abilities.canDelete

  return (
    <>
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
              <GradeFilter
                value={list.roleIds}
                onValueChange={list.setRoleIds}
              />
            }
            selectable={canSelect}
            getRowLabel={toFullName}
          />
        </RevealItem>
      </Reveal>

      {canSelect ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          onClear={list.clearSelection}
        >
          {abilities.canSuspend ? (
            <SuspendEmployeesAction
              employees={list.selected}
              onRequest={actions.suspend}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemoveEmployeesAction
              employees={list.selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
