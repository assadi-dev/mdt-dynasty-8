import {
  columnVisibilityFeature,
  createColumnHelper,
  metaHelper,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table"

// Ce qu'une colonne déclare en plus de sa définition TanStack.
//  - `label` : son nom en clair, pour le menu « Colonnes » et l'annonce du tri (l'en-tête peut
//    être vide ou une icône) ;
//  - `headerClassName` / `cellClassName` : largeur, alignement, police (IBAN en monospace…) ;
//  - `locked` : la colonne n'est jamais masquée (avec `enableHiding: false`) mais figure au menu
//    « Colonnes », cochée, grisée et marquée d'un cadenas (la colonne « Bien » de la liste des biens).
export type DataTableColumnMeta = {
  label: string
  locked?: boolean
  headerClassName?: string
  cellClassName?: string
}

// Les features de tous les tableaux de l'app (TanStack Table v9). Le tri, la page et la recherche
// sont faits par l'API : aucun modèle de lignes trié ou paginé n'est enregistré (`manualSorting`,
// et la pagination reste hors du tableau). Objet de module : une référence stable.
export const DATA_TABLE_FEATURES = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
  columnMeta: metaHelper<DataTableColumnMeta>(),
})

export type DataTableFeatures = typeof DATA_TABLE_FEATURES

// Les colonnes d'un tableau, telles que `DataTable` les reçoit. `any` : chaque colonne garde le
// type de sa propre valeur (`helper.columns([...])`).
export type DataTableColumns<TData extends RowData> = ReadonlyArray<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ColumnDef<DataTableFeatures, TData, any>
>

// Le helper de colonnes d'une page : `const helper = createDataTableColumnHelper<Employee>()`.
// L'id d'une colonne triable est un champ de tri de l'API (`EMPLOYEE_SORT_FIELDS`) ; une colonne
// que l'API ne trie pas déclare `enableSorting: false`.
export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>()
}
