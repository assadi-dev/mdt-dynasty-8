"use client"

import { PlusIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useCreateTransactionModal } from "../hooks/use-create-transaction-modal"
import { useTransactionOptions } from "../hooks/use-transaction-options"
import { useTransactionRowActions } from "../hooks/use-transaction-row-actions"
import { useTransactionsSelectionActions } from "../hooks/use-transactions-selection-actions"
import { useTransactionsTable } from "../hooks/use-transactions-table"
import type { TransactionAbilities } from "../types/transaction"
import { RemoveTransactionsAction } from "./selection-actions/remove-transactions-action"
import { SetTransactionsStatusAction } from "./selection-actions/set-transactions-status-action"
import { TransactionsFilters } from "./transactions-filters"
import { createTransactionColumns } from "./table/transaction-columns"
import { TransactionsEmpty } from "./table/transactions-empty"

// Le nom d'une ligne pour sa case (« Sélectionner la ligne Eli House — Mitch Crown »). Fonction de module :
// une référence stable.
const getRowLabel = (transaction: Transaction) =>
  `${transaction.property.name} — ${toFullName(transaction.client)}`

// La page « Locations - Ventes » (maquette `QJktN`) : le tableau partagé, branché sur
// `GET /api/v1/transactions`. Recherche, filtres, tri, page et colonnes affichées passent par
// `useTransactionsTable`. La barre d'outils, de gauche à droite : la recherche (bien, client, n° de clé…),
// « Filtres » (catégorie, type, statut) et « Colonnes ». Cocher des lignes ouvre la barre d'actions groupées :
// « Changer le statut » (avec le droit de modifier) puis « Supprimer » (avec le droit de suppression). « Ajouter »
// (le seul bouton or plein, avec le droit de création) ouvre la fenêtre en trois étapes.
export function TransactionsPageClient({
  abilities,
}: {
  abilities: TransactionAbilities
}) {
  const list = useTransactionsTable()
  const options = useTransactionOptions()
  const rowActions = useTransactionRowActions({ onRemoved: list.deselect })
  const openCreate = useCreateTransactionModal()
  const actions = useTransactionsSelectionActions({
    onDone: list.clearSelection,
  })
  const selectable = abilities.canUpdate || abilities.canDelete

  const columns = useMemo(
    () => createTransactionColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={TRANSACTION.table.label}
            columns={columns}
            data={list.transactions}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <TransactionsEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            search={{
              ...TRANSACTION.search,
              className: "sm:w-[400px]",
            }}
            selectable={selectable}
            toolbar={
              abilities.canCreate ? (
                <Button
                  type="button"
                  onClick={openCreate}
                  className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                >
                  <PlusIcon className="size-4" />
                  {TRANSACTION.button.create}
                </Button>
              ) : null
            }
            getRowLabel={getRowLabel}
            rowClassName="h-[68px]"
            filters={
              <TransactionsFilters
                value={list.filters}
                categoryOptions={options.categoryOptions}
                typeOptions={options.typeOptions}
                optionsPending={options.isPending}
                onApply={list.setFilters}
              />
            }
          />
        </RevealItem>
      </Reveal>

      {selectable ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {abilities.canUpdate ? (
            <SetTransactionsStatusAction
              transactions={list.selected}
              onRequest={actions.setStatus}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemoveTransactionsAction
              transactions={list.selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
