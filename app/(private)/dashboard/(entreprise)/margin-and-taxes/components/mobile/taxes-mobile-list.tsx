"use client"

import { Pagination } from "@/components/shared/pagination/pagination"
import { CHARGES } from "@/constants/charges"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

import type { useTaxesTable } from "../../hooks/use-taxes-table"
import type { TaxRowActions } from "../../hooks/use-tax-row-actions"
import { formatTaxValue, toCountLabel } from "../../services/charges.utils"
import type { ResourceAbilities } from "../../types/charges"
import { TAX_TONE } from "../charge-tone"
import { DeleteTaxAction } from "../table/delete-tax-action"
import { EditTaxAction } from "../table/edit-tax-action"
import { TaxesEmpty } from "../table/taxes-empty"
import { TypeFilter } from "../table/type-filter"
import { ChargeCard } from "./charge-card"
import { ChargeCardList } from "./charge-card-list"
import { ChargeMobileToolbar } from "./charge-mobile-toolbar"
import { ChargeSortMenu } from "./charge-sort-menu"

// L'onglet « Taxes » en vue mobile : la barre d'outils (onglets, recherche, compteur, tri), une carte par
// taxe (médaillon or, nom, description sur une ligne, taux en grand, menu « ⋮ » : modifier, puis
// supprimer en dernier) et la pagination. Mêmes données et même état d'URL que le tableau
// (`useTaxesTable`) ; pas de sélection multiple, la suppression se fait carte par carte.
export function TaxesMobileList({
  list,
  abilities,
  rowActions,
  tabs,
  activeId,
  onSelect,
}: {
  list: ReturnType<typeof useTaxesTable>
  abilities: ResourceAbilities
  rowActions: TaxRowActions
  tabs: React.ReactNode
  activeId: string | undefined
  onSelect: (tax: Tax) => void
}) {
  const { controls } = list

  return (
    <div className="flex flex-col gap-4">
      <ChargeMobileToolbar
        tabs={tabs}
        search={controls.search}
        onSearchChange={controls.onSearchChange}
        searchLabel={TAX.search.label}
        searchPlaceholder={TAX.search.placeholder}
        filter={
          <TypeFilter value={list.type} onValueChange={list.setType} compact />
        }
        count={toCountLabel(list.total, TAX.count)}
        sort={
          <ChargeSortMenu
            sorting={controls.sorting}
            onSortingChange={controls.onSortingChange}
          />
        }
      />

      <ChargeCardList
        label={TAX.table.label}
        isEmpty={list.taxes.length === 0}
        isPending={list.isPending}
        isRefetching={list.isRefetching}
        isError={list.isError}
        onRetry={() => list.refetch()}
        empty={
          <TaxesEmpty
            isFiltered={list.isFiltered}
            onReset={list.resetFilters}
          />
        }
      >
        {list.taxes.map((tax) => (
          <ChargeCard
            key={tax.id}
            icon={TAX_TONE.icon}
            tone={TAX_TONE}
            title={tax.name}
            subtitle={
              <span className="truncate text-[11.5px] text-muted-foreground">
                {tax.description ?? TAX.noValue}
              </span>
            }
            value={formatTaxValue(tax)}
            active={tax.id === activeId}
            onSelect={() => onSelect(tax)}
            actionsLabel={`${CHARGES.mobile.actions} ${tax.name}`}
            actions={[
              abilities.canUpdate && (
                <EditTaxAction
                  key="edit"
                  tax={tax}
                  onRequest={rowActions.edit}
                />
              ),
              abilities.canDelete && (
                <DeleteTaxAction
                  key="delete"
                  tax={tax}
                  onRequest={rowActions.remove}
                />
              ),
            ]}
          />
        ))}
      </ChargeCardList>

      {!list.isPending && !list.isError && list.total > 0 ? (
        <Pagination
          page={controls.page}
          pageCount={list.pageCount}
          pageSize={controls.pageSize}
          pageSizeOptions={controls.pageSizeOptions}
          onPageChange={controls.onPageChange}
          onPageSizeChange={controls.onPageSizeChange}
        />
      ) : null}
    </div>
  )
}
