"use client"

import { PlusIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName } from "@/lib/full-name"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import { useEmployeesTable } from "../hooks/use-employees-table"
import type { EmployeeAbilities } from "../types/employee"
import { EmployeeFormModal } from "./modal/employee-form-modal"
import { RemoveEmployeesAction } from "./selection-actions/remove-employees-action"
import { SuspendEmployeesAction } from "./selection-actions/suspend-employees-action"
import { createEmployeeColumns } from "./table/employee-columns"
import { EmployeesEmpty } from "./table/employees-empty"
import { GradeFilter } from "./table/grade-filter"
import { StatusFilter } from "./table/status-filter"

// La page Employés (maquette `I06FEl`) : le tableau partagé, branché sur `GET /api/v1/employees`.
// Recherche, filtres (statut, grades), tri, page, colonnes affichées et sélection passent par
// `useEmployeesTable`. « Ajouter un employé » (le seul bouton or plein) ouvre la fenêtre d'ajout.
// Cocher des lignes ouvre la barre d'actions groupées (« Suspendre », pas encore branché, et
// « Supprimer », qui ouvre la confirmation) ; les cases n'apparaissent que si l'une des deux est
// permise. Chaque ligne a son menu « ⋮ » (changer le mot de passe, modifier, supprimer, suspendre) :
// « Modifier » et « Supprimer » sont branchés, les deux autres pas encore. Supprimer, par la ligne
// ou par la sélection, passe par la même fenêtre de confirmation. Le panneau de détail viendra
// ensuite.
export function EmployeesPageClient({
  abilities,
}: {
  abilities: EmployeeAbilities
}) {
  const list = useEmployeesTable()
  const actions = useEmployeesSelectionActions({
    onDeleted: list.clearSelection,
  })
  const rowActions = useEmployeeRowActions({ abilities })
  const modal = useModalController()

  const columns = useMemo(
    () => createEmployeeColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  const canSelect = abilities.canSuspend || abilities.canDelete

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 600 px de
  // large (maquette `s518m2`), un peu plus que `lg`.
  const openCreate = () =>
    modal.open({
      components: <EmployeeFormModal />,
      size: "lg",
      contentClassName: "sm:max-w-[600px]",
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={EMPLOYEE.table.label}
            columns={columns}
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
            toolbar={
              abilities.canCreate ? (
                <Button
                  type="button"
                  onClick={openCreate}
                  className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold"
                >
                  <PlusIcon className="size-4" />
                  {EMPLOYEE.button.create}
                </Button>
              ) : null
            }
            filters={
              <>
                <StatusFilter
                  value={list.status}
                  onValueChange={list.setStatus}
                />
                <GradeFilter
                  value={list.roleIds}
                  onValueChange={list.setRoleIds}
                />
              </>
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
