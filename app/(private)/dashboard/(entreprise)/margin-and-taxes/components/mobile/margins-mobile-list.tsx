"use client"

import { Pagination } from "@/components/shared/pagination/pagination"
import { CHARGES } from "@/constants/charges"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

import type { MarginRowActions } from "../../hooks/use-margin-row-actions"
import type { useMarginsTable } from "../../hooks/use-margins-table"
import { formatSignedPercent, toCountLabel } from "../../services/charges.utils"
import type { MarginAbilities } from "../../types/charges"
import { OPERATOR_TONES } from "../charge-tone"
import { AssignMarginZoneAction } from "../table/assign-margin-zone-action"
import { DeleteMarginAction } from "../table/delete-margin-action"
import { EditMarginAction } from "../table/edit-margin-action"
import { MarginsEmpty } from "../table/margins-empty"
import {
  CommercialModeBadge,
  OperatorBadge,
  ZoneBadge,
} from "../table/margin-cells"
import { MarginsFilters } from "../table/margins-filters"
import { ChargeCard } from "./charge-card"
import { ChargeCardList } from "./charge-card-list"
import { ChargeMobileToolbar } from "./charge-mobile-toolbar"
import { ChargeSortMenu } from "./charge-sort-menu"

// L'onglet « Marges » en vue mobile (maquette `ONIoK`) : la barre d'outils (onglets, recherche, filtre
// « Filtres » (secteur et sens), compteur, tri), une carte par marge (médaillon du sens, nom, pastilles de la commercialisation, du sens et du secteur, pourcentage en grand,
// menu « ⋮ » : affecter à un secteur, modifier, puis supprimer en dernier) et la pagination. Mêmes données et même état d'URL que
// le tableau (`useMarginsTable`) ; pas de sélection multiple, la suppression se fait carte par carte.
export function MarginsMobileList({
  list,
  abilities,
  rowActions,
  tabs,
  activeId,
  onSelect,
}: {
  list: ReturnType<typeof useMarginsTable>
  abilities: MarginAbilities
  rowActions: MarginRowActions
  tabs: React.ReactNode
  activeId: string | undefined
  onSelect: (margin: TransactionType) => void
}) {
  const { controls } = list

  return (
    <div className="flex flex-col gap-4">
      <ChargeMobileToolbar
        tabs={tabs}
        search={controls.search}
        onSearchChange={controls.onSearchChange}
        searchLabel={MARGIN.search.label}
        searchPlaceholder={MARGIN.search.placeholder}
        filter={
          <MarginsFilters
            value={{ operator: list.operator, zoneIds: list.zoneIds }}
            onApply={list.setFilters}
            compact
          />
        }
        count={toCountLabel(list.total, MARGIN.count)}
        sort={
          <ChargeSortMenu
            sorting={controls.sorting}
            onSortingChange={controls.onSortingChange}
          />
        }
      />

      <ChargeCardList
        label={MARGIN.table.label}
        isEmpty={list.margins.length === 0}
        isPending={list.isPending}
        isRefetching={list.isRefetching}
        isError={list.isError}
        onRetry={() => list.refetch()}
        empty={
          <MarginsEmpty
            isFiltered={list.isFiltered}
            onReset={list.resetFilters}
          />
        }
      >
        {list.margins.map((margin) => {
          const tone = OPERATOR_TONES[margin.operator]
          return (
            <ChargeCard
              key={margin.id}
              icon={tone.icon}
              tone={tone}
              title={margin.name}
              subtitle={
                <span className="flex flex-wrap gap-1.5 self-start">
                  <CommercialModeBadge commercialMode={margin.commercialMode} />
                  <OperatorBadge operator={margin.operator} />
                  {margin.zone ? <ZoneBadge zone={margin.zone} /> : null}
                </span>
              }
              value={formatSignedPercent(margin.value, margin.operator)}
              active={margin.id === activeId}
              onSelect={() => onSelect(margin)}
              actionsLabel={`${CHARGES.mobile.actions} ${margin.name}`}
              actions={[
                abilities.canAssignZone && (
                  <AssignMarginZoneAction
                    key="assign-zone"
                    margin={margin}
                    onRequest={rowActions.assignZone}
                  />
                ),
                abilities.canUpdate && (
                  <EditMarginAction
                    key="edit"
                    margin={margin}
                    onRequest={rowActions.edit}
                  />
                ),
                abilities.canDelete && (
                  <DeleteMarginAction
                    key="delete"
                    margin={margin}
                    onRequest={rowActions.remove}
                  />
                ),
              ]}
            />
          )
        })}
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
