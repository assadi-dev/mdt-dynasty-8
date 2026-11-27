"use client"

import { LogOutIcon, PlusIcon } from "lucide-react"
import { useCallback, useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName } from "@/lib/full-name"

import { EmployeeFormModal } from "@/app/(private)/dashboard/(entreprise)/employees/components/modal/employee-form-modal"
import { useAccountRowActions } from "../hooks/use-account-row-actions"
import { useAccountsSelectionActions } from "../hooks/use-accounts-selection-actions"
import { useAccountsTable } from "../hooks/use-accounts-table"
import { isOwnAccount } from "../services/accounts.utils"
import type { AccountAbilities } from "../types/account"
import { RevokeAllSessionsModal } from "./modal/revoke-all-sessions-modal"
import { ChangeAccountsRoleAction } from "./selection-actions/change-accounts-role-action"
import { LiftAccountsAction } from "./selection-actions/lift-accounts-action"
import { RemoveAccountsAction } from "./selection-actions/remove-accounts-action"
import { RevokeAccountsSessionsAction } from "./selection-actions/revoke-accounts-sessions-action"
import { SuspendAccountsAction } from "./selection-actions/suspend-accounts-action"
import { createAccountColumns } from "./table/account-columns"
import { AccountsEmpty } from "./table/accounts-empty"
import { RoleFilter } from "./table/role-filter"
import { StatusFilter } from "./table/status-filter"

// La page Comptes (maquette `XrvD4`) : la vue « accès » des membres de l'agence, branchée sur
// `GET /api/v1/accounts`. Recherche (nom, identifiant), filtres (statut, rôles), tri, page et
// colonnes affichées passent par `useAccountsTable`. Chaque ligne a son menu « ⋮ » : suspendre ou
// lever la suspension, attribuer un rôle, réinitialiser le mot de passe, déconnecter tous les
// appareils, modifier (la fiche), puis supprimer (le compte part avec sa fiche, archivée). Cocher des
// lignes ouvre la barre d'actions groupées : suspendre (comptes actifs), lever la suspension (comptes
// suspendus), attribuer un rôle, déconnecter, puis supprimer, toujours en dernier ; son propre compte ne se coche
// pas. « Tout déconnecter » (barre d'outils) ferme les sessions de tous les comptes connectés que l'on
// gère. « Créer un compte » (le seul bouton or plein) ouvre la fenêtre d'ajout de la page Employés : le
// compte naît avec sa fiche.
export function AccountsPageClient({
  abilities,
}: {
  abilities: AccountAbilities
}) {
  const list = useAccountsTable()
  const actions = useAccountRowActions({
    abilities,
    onRemoved: list.deselect,
  })
  const selectionActions = useAccountsSelectionActions({
    onDone: list.clearSelection,
  })
  const modal = useModalController()

  const canSelect =
    abilities.canSuspend ||
    abilities.canLift ||
    abilities.canChangeRole ||
    abilities.canRevokeSessions ||
    abilities.canDelete
  // Son propre compte ne se coche pas : chaque action le refuserait (« Mon profil »).
  const { currentUserId } = abilities
  const canSelectRow = useCallback(
    (account: Account) => !isOwnAccount(account, currentUserId),
    [currentUserId]
  )
  // « Suspendre » ne reçoit que les comptes actifs cochés, « Lever la suspension » que les suspendus.
  const suspendable = list.selected.filter((account) => !account.suspended)
  const liftable = list.selected.filter((account) => account.suspended)

  // Comme sur la page Employés : 600 px de large, et un faux clic à côté ne vide pas la saisie.
  const openCreate = () =>
    modal.open({
      components: <EmployeeFormModal />,
      size: "lg",
      contentClassName: "sm:max-w-[600px]",
      disablePointerDismissal: true,
    })

  // Une alerte : elle coupe l'accès de toute l'équipe, un clic à côté ne la ferme pas.
  const openRevokeAll = () =>
    modal.open({
      components: <RevokeAllSessionsModal />,
      size: "md",
      role: "alertdialog",
    })

  const columns = useMemo(
    () => createAccountColumns({ abilities, actions }),
    [abilities, actions]
  )

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={ACCOUNT.table.label}
            columns={columns}
            data={list.accounts}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <AccountsEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            search={ACCOUNT.search}
            filters={
              <>
                <StatusFilter
                  value={list.status}
                  onValueChange={list.setStatus}
                />
                <RoleFilter
                  value={list.roleIds}
                  onValueChange={list.setRoleIds}
                />
              </>
            }
            toolbar={
              <>
                {abilities.canRevokeSessions ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openRevokeAll}
                    className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                  >
                    <LogOutIcon className="size-4" />
                    {ACCOUNT.button.revokeAll}
                  </Button>
                ) : null}
                {abilities.canCreate ? (
                  <Button
                    type="button"
                    onClick={openCreate}
                    className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                  >
                    <PlusIcon className="size-4" />
                    {ACCOUNT.button.create}
                  </Button>
                ) : null}
              </>
            }
            selectable={canSelect}
            canSelectRow={canSelectRow}
            getRowLabel={toFullName}
          />
        </RevealItem>
      </Reveal>

      {canSelect ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {abilities.canSuspend && suspendable.length > 0 ? (
            <SuspendAccountsAction
              accounts={suspendable}
              onRequest={selectionActions.suspend}
            />
          ) : null}
          {abilities.canLift && liftable.length > 0 ? (
            <LiftAccountsAction
              accounts={liftable}
              onRequest={selectionActions.lift}
            />
          ) : null}
          {abilities.canChangeRole ? (
            <ChangeAccountsRoleAction
              accounts={list.selected}
              onRequest={selectionActions.changeRole}
            />
          ) : null}
          {abilities.canRevokeSessions ? (
            <RevokeAccountsSessionsAction
              accounts={list.selected}
              onRequest={selectionActions.revokeSessions}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemoveAccountsAction
              accounts={list.selected}
              onRequest={selectionActions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
