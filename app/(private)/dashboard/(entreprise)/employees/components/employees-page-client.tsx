"use client"

import { PlusIcon } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName } from "@/lib/full-name"

import { useEmployeePanel } from "../hooks/use-employee-panel"
import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { useEmployeesSelectionActions } from "../hooks/use-employees-selection-actions"
import { useEmployeesTable } from "../hooks/use-employees-table"
import { isLiftable, isSuspendable } from "../services/employees.utils"
import type { EmployeeAbilities } from "../types/employee"
import { EmployeeDetailPanel } from "./detail/employee-detail-panel"
import { EmployeeFormModal } from "./modal/employee-form-modal"
import { AssignEmployeesZoneAction } from "./selection-actions/assign-employees-zone-action"
import { LiftEmployeesAction } from "./selection-actions/lift-employees-action"
import { RemoveEmployeesAction } from "./selection-actions/remove-employees-action"
import { SuspendEmployeesAction } from "./selection-actions/suspend-employees-action"
import { createEmployeeColumns } from "./table/employee-columns"
import { EmployeesEmpty } from "./table/employees-empty"
import { GradeFilter } from "./table/grade-filter"
import { StatusFilter } from "./table/status-filter"
import { ZoneFilter } from "./table/zone-filter"

// La page Employés (maquette `I06FEl`) : le tableau partagé, branché sur `GET /api/v1/employees`.
// Recherche, filtres (statut, grades), tri, page, colonnes affichées et sélection passent par
// `useEmployeesTable`. « Ajouter un employé » (le seul bouton or plein) ouvre la fenêtre d'ajout.
// Cocher des lignes ouvre la barre d'actions groupées (« Suspendre », qui ouvre la fenêtre de
// suspension, « Lever la suspension » et « Supprimer », qui ouvrent une confirmation) ; les cases
// n'apparaissent que si « Suspendre » ou « Supprimer » est permis. « Suspendre » et « Lever la
// suspension » dépendent de ce qui est coché : comptes actifs, comptes suspendus, ou les deux. Chaque ligne a son menu « ⋮ »
// (suspendre — ou lever la suspension d'un compte suspendu —, modifier, puis supprimer en dernier). Supprimer,
// suspendre et lever la suspension, par la ligne ou par la sélection, passent par la même fenêtre.
// L'avatar et le nom d'une ligne
// ouvrent le panneau de détail à droite du tableau (maquette `RbeMX`, `?employee=<id>` dans l'URL) :
// coordonnées, affectation et compte de connexion (sans pied d'actions : modifier et supprimer passent par le menu « ⋮ » de la ligne).
export function EmployeesPageClient({
  abilities,
}: {
  abilities: EmployeeAbilities
}) {
  const list = useEmployeesTable()
  const actions = useEmployeesSelectionActions({
    onDeleted: list.clearSelection,
    onSuspended: list.clearSelection,
    onLifted: list.clearSelection,
    onAssigned: list.clearSelection,
  })
  const rowActions = useEmployeeRowActions({
    abilities,
    onRemoved: list.deselect,
  })
  const modal = useModalController()
  const panel = useEmployeePanel()

  const columns = useMemo(
    () =>
      createEmployeeColumns({
        abilities,
        actions: rowActions,
        // Désactivé en vue mobile : les lignes ne s'ouvrent pas.
        onOpen: panel.enabled ? panel.open : undefined,
      }),
    [abilities, rowActions, panel.enabled, panel.open]
  )

  const canSelect =
    abilities.canSuspend ||
    abilities.canLift ||
    abilities.canAssignZone ||
    abilities.canDelete
  // La barre ne propose « Suspendre » que s'il y a un compte actif parmi les cochés, et « Lever la
  // suspension » que s'il y a un compte suspendu : une sélection mêlée les propose toutes deux, chacune
  // ne recevant que les employés qu'elle concerne.
  const suspendable = list.selected.filter(isSuspendable)
  const liftable = list.selected.filter(isLiftable)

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
        <RevealItem className="flex items-start">
          <div className="min-w-0 flex-1">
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
                    className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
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
                  <ZoneFilter
                    value={list.zoneIds}
                    onValueChange={list.setZoneIds}
                  />
                </>
              }
              selectable={canSelect}
              getRowLabel={toFullName}
              activeRowId={panel.id}
            />
          </div>
          {/* `initial={false}` : un lien `?employee=` rouvre le panneau déjà en place, sans l'animer.
              La clé est fixe : passer d'un employé à un autre ne rejoue ni l'entrée ni la sortie. */}
          <AnimatePresence initial={false}>
            {panel.id ? (
              <EmployeeDetailPanel
                key="employee-detail"
                id={panel.id}
                placeholder={list.employees.find(({ id }) => id === panel.id)}
                abilities={abilities}
                actions={rowActions}
                autoFocus={panel.interacted}
                onClose={panel.close}
              />
            ) : null}
          </AnimatePresence>
        </RevealItem>
      </Reveal>

      {canSelect ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {abilities.canSuspend && suspendable.length > 0 ? (
            <SuspendEmployeesAction
              employees={suspendable}
              onRequest={actions.suspend}
            />
          ) : null}
          {abilities.canLift && liftable.length > 0 ? (
            <LiftEmployeesAction
              employees={liftable}
              onRequest={actions.lift}
            />
          ) : null}
          {abilities.canAssignZone ? (
            <AssignEmployeesZoneAction
              employees={list.selected}
              onRequest={actions.assignZone}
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
