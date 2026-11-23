"use client"

import {
  FlexRender,
  useTable,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table"
import { useEffect, useMemo } from "react"

import { ListError } from "@/components/shared/ListStates/list-states"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Pagination } from "@/components/shared/pagination/pagination"
import { Checkbox } from "@/components/ui/checkbox"
import {
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

import { DataTableColumnHeader } from "./data-table-column-header"
import { DataTableColumnsMenu } from "./data-table-columns-menu"
import {
  DATA_TABLE_FEATURES,
  type DataTableColumns,
  type DataTableFeatures,
} from "./data-table-features"
import { DataTableSkeletonRows } from "./data-table-skeleton"
import type { DataTableControls } from "./hooks/use-data-table"

export const SELECT_COLUMN_ID = "select"

const CHECKBOX =
  "border-foreground/30 data-checked:border-primary-edge data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:border-primary-edge data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:bg-transparent dark:data-checked:bg-primary"

// Un clic sur un élément interactif d'une cellule (case, bouton, lien, menu) n'ouvre pas la ligne.
const INTERACTIVE =
  "a, button, input, label, [role='checkbox'], [role='menuitem']"

const rowId = (row: { id: string }) => row.id

type DataTableProps<TData extends { id: string }> = {
  // Nom du tableau pour les technologies d'assistance (« Liste des employés »).
  label: string
  // Colonnes de la page (`createDataTableColumnHelper`), en constante de module : une référence
  // stable. L'id d'une colonne triable est un champ de tri de l'API.
  columns: DataTableColumns<TData>
  // La page affichée, telle que l'API la renvoie, en référence stable (pas de `?? []` en ligne).
  data: TData[]
  // L'état et les actions, de `useDataTable` : tri, recherche et page partent vers l'API.
  controls: DataTableControls
  // Le nombre total de lignes et de pages qui correspondent à la recherche.
  total: number
  pageCount: number
  // Premier chargement : `SKELETON_ROWS` lignes de squelette.
  isLoading?: boolean
  // Une autre page, un autre tri ou une autre recherche charge : les lignes d'avant restent,
  // atténuées.
  isRefetching?: boolean
  isError?: boolean
  onRetry?: () => void
  // Ce qui remplace le tableau quand la page n'a aucune ligne (`ListEmpty`).
  empty?: React.ReactNode
  // Placeholder et nom accessible de la recherche ; sans eux, pas de champ de recherche. `className`
  // règle sa largeur dès `sm` (290 px par défaut ; 400 px sur la page Biens).
  search?: { label: string; placeholder: string; className?: string }
  // Ajoute une colonne de cases à cocher (et « tout cocher » pour la page).
  selectable?: boolean
  // Avec `selectable` : une ligne refusée a sa case désactivée et « tout cocher » la saute (son propre
  // compte, page Comptes). Référence stable (fonction de module ou `useCallback`).
  canSelectRow?: (row: TData) => boolean
  // Nom de la ligne pour sa case (« Sélectionner la ligne Weston Dominic »). Fonction de module.
  getRowLabel?: (row: TData) => string
  // Rend la ligne cliquable (souris et Entrée) ; sans lui, la ligne est inerte.
  onRowClick?: (row: TData) => void
  // La ligne dont la page affiche le détail à côté (un panneau) : fond et contour or. Distincte de
  // la sélection (cases à cocher).
  activeRowId?: string | null
  // Ce qui précède la barre d'outils, seul sur sa propre rangée au-dessus d'elle (les onglets de la
  // page Marges et taxes).
  leading?: React.ReactNode
  // Filtres de la page (`DataTableMultiSelectFilter`, `MenuSelect`), juste à gauche de « Colonnes ».
  filters?: React.ReactNode
  // Contrôles propres à la page, tout à droite de la barre, après « Colonnes » (« Ajouter »).
  toolbar?: React.ReactNode
  // Classes de chaque ligne du corps : la hauteur (54 px par défaut ; 68 px pour les biens, qui portent
  // une vignette).
  rowClassName?: string
  // Classe de la zone qui défile : sa hauteur maximale borne le tableau et garde l'en-tête
  // collé en haut.
  scrollAreaClassName?: string
  className?: string
}

function selectColumn<TData extends { id: string }>(
  getRowLabel?: (row: TData) => string
): ColumnDef<DataTableFeatures, TData> {
  return {
    id: SELECT_COLUMN_ID,
    enableSorting: false,
    enableHiding: false,
    meta: {
      label: LIST.table.selectRow,
      headerClassName: "w-10 pr-0",
      cellClassName: "w-10 pr-0",
    },
    header: ({ table }) => {
      const all = table.getIsAllPageRowsSelected()
      return (
        <Checkbox
          aria-label={LIST.table.selectPage}
          checked={all}
          indeterminate={!all && table.getIsSomePageRowsSelected()}
          onCheckedChange={(checked) =>
            table.toggleAllPageRowsSelected(checked)
          }
          className={CHECKBOX}
        />
      )
    },
    cell: ({ row }) => (
      <Checkbox
        aria-label={
          getRowLabel
            ? `${LIST.table.selectRow} ${getRowLabel(row.original)}`
            : LIST.table.selectRow
        }
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
        className={CHECKBOX}
      />
    ),
  }
}

// Le tableau du back-office, partagé par toutes les listes paginées côté serveur (TanStack Table
// v9). Barre d'outils (recherche, contrôles de la page, « Colonnes »), en-tête collé en haut de
// la zone qui défile, colonnes triables et masquables, cases à cocher, lignes cliquables,
// squelette au premier chargement, pagination.
//
// Il n'ordonne, ne filtre et ne découpe rien : `data` est la page déjà triée par l'API
// (`manualSorting`), et chaque action passe par `controls` (`useDataTable`), qui l'écrit dans
// l'URL et en tire les paramètres de la requête.
export function DataTable<TData extends { id: string }>({
  label,
  columns,
  data,
  controls,
  total,
  pageCount,
  isLoading = false,
  isRefetching = false,
  isError = false,
  onRetry,
  empty,
  search,
  selectable = false,
  canSelectRow,
  getRowLabel,
  onRowClick,
  activeRowId,
  leading,
  filters,
  toolbar,
  rowClassName,
  scrollAreaClassName,
  className,
}: DataTableProps<TData>) {
  const allColumns = useMemo(
    () => (selectable ? [selectColumn(getRowLabel), ...columns] : columns),
    [selectable, getRowLabel, columns]
  )

  const table = useTable({
    features: DATA_TABLE_FEATURES,
    columns: allColumns,
    data,
    getRowId: rowId,
    state: {
      sorting: controls.sorting,
      rowSelection: controls.rowSelection,
      columnVisibility: controls.columnVisibility,
    },
    onSortingChange: controls.onSortingChange,
    onRowSelectionChange: controls.onRowSelectionChange,
    onColumnVisibilityChange: controls.onColumnVisibilityChange,
    manualSorting: true,
    enableMultiSort: false,
    enableRowSelection:
      selectable && canSelectRow
        ? (row) => canSelectRow(row.original)
        : selectable,
  })

  // Une page au-delà de la dernière (sa dernière ligne vient d'être supprimée, un lien périmé) :
  // retour à la dernière page qui existe.
  const { page, onPageChange } = controls
  const lastPage = Math.max(pageCount, 1)
  useEffect(() => {
    if (!isLoading && !isError && page > lastPage) onPageChange(lastPage)
  }, [isLoading, isError, page, lastPage, onPageChange])

  const visibleColumns = table.getVisibleLeafColumns()
  const rows = table.getRowModel().rows
  const isEmpty = !isLoading && !isError && rows.length === 0

  const openRow = onRowClick
    ? (row: Row<DataTableFeatures, TData>, target: EventTarget) => {
        if ((target as Element).closest?.(INTERACTIVE)) return
        onRowClick(row.original)
      }
    : undefined

  const searchField = search ? (
    <SearchField
      value={controls.search}
      onChange={controls.onSearchChange}
      label={search.label}
      placeholder={search.placeholder}
      className={search.className ?? "sm:w-[290px]"}
    />
  ) : null

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Deux rangées : `leading` (les onglets) seul sur la première, puis la recherche à gauche et les
          contrôles de la page à droite. */}
      {leading ? <div className="flex items-center">{leading}</div> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {searchField ?? <span />}
        {/* Vue mobile : une grille à 2 colonnes, chaque contrôle remplit sa cellule (un filtre ou un
            bouton de la page qui veut toute la largeur prend `max-sm:col-span-2`). Dès `sm` : une
            rangée qui passe à la ligne. */}
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
          {filters}
          <DataTableColumnsMenu
            table={table}
            onReset={controls.onColumnVisibilityReset}
          />
          {toolbar}
        </div>
      </div>

      {isError ? (
        <ListError onRetry={() => onRetry?.()} />
      ) : isEmpty ? (
        empty
      ) : (
        <div className="overflow-hidden rounded-2xl border border-foreground/12 bg-card">
          <div
            data-slot="data-table-scroll-area"
            className={cn(
              "max-h-[calc(100dvh-16rem)] overflow-auto",
              scrollAreaClassName
            )}
          >
            <table
              aria-label={label}
              aria-busy={isLoading || isRefetching}
              className="w-full caption-bottom text-[13px] text-foreground"
            >
              <TableHeader className="sticky top-0 z-10 bg-secondary [&_tr]:border-foreground/12">
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id} className="hover:bg-transparent">
                    {group.headers.map((header) => (
                      <DataTableColumnHeader key={header.id} header={header} />
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody
                className={cn(
                  "transition-opacity",
                  isRefetching && "opacity-60"
                )}
              >
                {isLoading ? (
                  <DataTableSkeletonRows
                    columns={visibleColumns}
                    selectColumnId={SELECT_COLUMN_ID}
                  />
                ) : (
                  rows.map((row) => {
                    const selected = row.getIsSelected()
                    return (
                      <TableRow
                        key={row.id}
                        data-state={selected ? "selected" : undefined}
                        data-active={
                          row.id === activeRowId ? "true" : undefined
                        }
                        tabIndex={openRow ? 0 : undefined}
                        onClick={
                          openRow
                            ? (event) => openRow(row, event.target)
                            : undefined
                        }
                        onKeyDown={
                          openRow
                            ? (event) => {
                                if (
                                  event.key === "Enter" &&
                                  event.target === event.currentTarget
                                )
                                  openRow(row, event.target)
                              }
                            : undefined
                        }
                        className={cn(
                          "group/row h-[54px] border-foreground/8 hover:bg-foreground/8 data-[active=true]:bg-tint/16 data-[active=true]:outline data-[active=true]:-outline-offset-1 data-[active=true]:outline-ring/50 data-[state=selected]:bg-tint/8",
                          openRow &&
                            "cursor-pointer outline-none focus-visible:bg-foreground/8 focus-visible:shadow-lux-focus",
                          rowClassName
                        )}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell
                            key={cell.id}
                            className={cn(
                              "px-3",
                              cell.column.columnDef.meta?.cellClassName
                            )}
                          >
                            <FlexRender cell={cell} />
                          </TableCell>
                        ))}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </table>
          </div>
        </div>
      )}

      {!isLoading && !isError && total > 0 ? (
        <Pagination
          page={controls.page}
          pageCount={pageCount}
          pageSize={controls.pageSize}
          pageSizeOptions={controls.pageSizeOptions}
          onPageChange={controls.onPageChange}
          onPageSizeChange={controls.onPageSizeChange}
        />
      ) : null}
    </div>
  )
}
