"use client"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { PeriodPicker } from "@/components/shared/PeriodPicker/period-picker"
import { Pagination } from "@/components/shared/pagination/pagination"
import { AUDIT_LOG } from "@/constants/audit-log"
import { useMediaQuery } from "@/hooks/use-media-query"

import { useAuditLogDetailModal } from "../hooks/use-audit-log-detail-modal"
import { useAuditLogsTable } from "../hooks/use-audit-logs-table"
import type { AuditLogAbilities } from "../types/audit-log"
import { AuditLogCardList } from "./card/audit-log-card-list"
import { auditLogColumns } from "./table/audit-log-columns"
import { AuditLogsEmpty } from "./table/audit-logs-empty"
import { AuthorFilter } from "./table/author-filter"
import { CategoryFilter } from "./table/category-filter"
import { RestorableFilter } from "./table/restorable-filter"

// `md` de Tailwind : en dessous, le tableau devient un fil de cartes.
const DESKTOP_QUERY = "(min-width: 48rem)"

// La page « Journal d'audit » (maquette `journal-audit`, `decisions/historique-des-actions.md`) : les actions de l'agence, branchées sur
// `GET /api/v1/audit-logs` (`audit-log:read-all`). Recherche (cible, auteur), filtres (auteur, catégorie, période — la semaine en cours
// par défaut —, « À restaurer » pour le rôle système), tri, page et colonnes passent par `useAuditLogsTable`, état dans l'URL. Une ligne
// ouvre son détail dans une fenêtre (feuille du bas sur mobile). Sous `md`, un fil de cartes par jour remplace le tableau. Lecture seule :
// aucun bouton or plein sur la page.
export function AuditLogsPageClient({
  abilities,
}: {
  abilities: AuditLogAbilities
}) {
  const list = useAuditLogsTable()
  const openDetail = useAuditLogDetailModal()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)

  // Les mêmes filtres au-dessus du tableau et du fil : la barre d'outils du tableau les range à gauche de « Colonnes ».
  const filters = (
    <>
      <AuthorFilter value={list.authorIds} onValueChange={list.setAuthorIds} />
      <CategoryFilter
        value={list.categories}
        onValueChange={list.setCategories}
      />
      <PeriodPicker
        texts={AUDIT_LOG.period}
        period={list.period}
        preset={list.preset}
        onChange={list.setPeriod}
      />
      {abilities.canRestore ? (
        <RestorableFilter
          value={list.restorable}
          onValueChange={list.setRestorable}
        />
      ) : null}
    </>
  )

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem>
        {isDesktop ? (
          <DataTable
            label={AUDIT_LOG.table.label}
            columns={auditLogColumns}
            data={list.logs}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <AuditLogsEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            search={AUDIT_LOG.search}
            filters={filters}
            onRowClick={openDetail}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <SearchField
              value={list.controls.search}
              onChange={list.controls.onSearchChange}
              label={AUDIT_LOG.search.label}
              placeholder={AUDIT_LOG.search.placeholder}
            />
            <div className="grid grid-cols-2 gap-3">{filters}</div>
            <AuditLogCardList
              logs={list.logs}
              isLoading={list.isPending}
              isRefetching={list.isRefetching}
              isError={list.isError}
              isFiltered={list.isFiltered}
              onRetry={() => list.refetch()}
              onReset={list.resetFilters}
              onSelect={openDetail}
            />
            {!list.isPending && !list.isError && list.total > 0 ? (
              <Pagination
                page={list.controls.page}
                pageCount={list.pageCount}
                pageSize={list.controls.pageSize}
                pageSizeOptions={list.controls.pageSizeOptions}
                onPageChange={list.controls.onPageChange}
                onPageSizeChange={list.controls.onPageSizeChange}
              />
            ) : null}
          </div>
        )}
      </RevealItem>
    </Reveal>
  )
}
