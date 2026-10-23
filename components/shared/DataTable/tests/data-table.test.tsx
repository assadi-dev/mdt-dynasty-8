import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { describe, expect, test, vi } from "vitest"

import { LIST } from "@/constants/list"

import { DataTable } from "../data-table"
import { createDataTableColumnHelper } from "../data-table-features"
import {
  createActionsColumn,
  DataTableAction,
  DataTableRowActions,
} from "../data-table-row-actions"
import { SKELETON_ROWS } from "../data-table-skeleton"
import { useDataTable, type DataTableQuery } from "../hooks/use-data-table"

type Item = { id: string; name: string; city: string; createdAt: string }

const ITEMS: Item[] = [
  { id: "a", name: "Weston", city: "Vinewood", createdAt: "2026-10-01" },
  { id: "b", name: "Hunter", city: "Paleto", createdAt: "2026-10-02" },
]
const NO_ITEMS: Item[] = []

const helper = createDataTableColumnHelper<Item>()
const COLUMNS = helper.columns([
  helper.accessor("name", { header: "Nom", meta: { label: "Nom" } }),
  helper.accessor("city", {
    header: "Ville",
    enableSorting: false,
    meta: { label: "Ville" },
  }),
  helper.accessor("createdAt", {
    header: "Créé le",
    meta: { label: "Créé le" },
  }),
])

const onEdit = vi.fn()
const onDelete = vi.fn()
const COLUMNS_WITH_ACTIONS = [
  ...COLUMNS,
  createActionsColumn<Item>({
    getLabel: (item) => item.name,
    getActions: (item) => [
      <DataTableAction
        key="edit"
        icon={PencilIcon}
        label="Modifier"
        onClick={() => onEdit(item.id)}
      />,
      item.id === "a" && (
        <DataTableAction
          key="delete"
          icon={Trash2Icon}
          label="Supprimer"
          destructive
          onClick={() => onDelete(item.id)}
        />
      ),
    ],
  }),
]

const OPTIONS = {
  sortFields: ["name", "createdAt"] as const,
  defaultSort: { orderBy: "name", orderDirection: "asc" },
  pageSizes: [10, 20] as const,
  defaultPageSize: 10,
  initialColumnVisibility: { createdAt: false },
} as const

const getName = (item: Item) => item.name

type HarnessProps = {
  data?: Item[]
  pageCount?: number
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  onRowClick?: (item: Item) => void
  activeRowId?: string | null
  withActions?: boolean
  onQuery?: (query: DataTableQuery<"name" | "createdAt">, ids: string[]) => void
}

function Harness({
  data = ITEMS,
  pageCount = 3,
  isLoading,
  isError,
  onRetry,
  onRowClick,
  activeRowId,
  withActions,
  onQuery,
}: HarnessProps) {
  const table = useDataTable(OPTIONS)
  onQuery?.(table.query, table.selectedIds)
  return (
    <DataTable
      label="Liste"
      columns={withActions ? COLUMNS_WITH_ACTIONS : COLUMNS}
      data={data}
      controls={table.controls}
      total={data.length}
      pageCount={pageCount}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
      empty={<p>Rien ici</p>}
      search={{ label: "Rechercher", placeholder: "Nom…" }}
      selectable
      getRowLabel={getName}
      onRowClick={onRowClick}
      activeRowId={activeRowId}
    />
  )
}

function renderTable(props: HarnessProps = {}, searchParams = "") {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={searchParams}
      onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
    >
      <Harness {...props} />
    </NuqsTestingAdapter>
  )
  return { onUrlUpdate, lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

const table = () => screen.getByRole("table", { name: "Liste" })
const bodyRows = () => within(table()).getAllByRole("row").slice(1)

describe("DataTable", () => {
  test("rend l'en-tête collé et une ligne par élément, colonnes masquées exclues", () => {
    renderTable()
    const header = table().querySelector("thead")
    expect(header).toHaveClass("sticky", "top-0")
    expect(
      within(table()).getByRole("columnheader", { name: /Nom/ })
    ).toBeInTheDocument()
    // `createdAt` est masquée par `initialColumnVisibility`.
    expect(within(table()).queryByText("Créé le")).not.toBeInTheDocument()
    expect(bodyRows()).toHaveLength(2)
    expect(screen.getByText("Weston")).toBeInTheDocument()
  })

  test("isLoading : cinq lignes de squelette, pas de pagination", () => {
    renderTable({ isLoading: true, data: NO_ITEMS })
    expect(screen.getAllByTestId("data-table-skeleton-row")).toHaveLength(
      SKELETON_ROWS
    )
    expect(SKELETON_ROWS).toBe(5)
    expect(
      screen.queryByRole("navigation", { name: LIST.pagination.label })
    ).not.toBeInTheDocument()
  })

  test("aucune ligne : `empty` remplace le tableau", () => {
    renderTable({ data: NO_ITEMS, pageCount: 0 })
    expect(screen.getByText("Rien ici")).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  test("erreur : « Réessayer » relance", () => {
    const onRetry = vi.fn()
    renderTable({ isError: true, onRetry })
    fireEvent.click(screen.getByRole("button", { name: LIST.error.retry }))
    expect(onRetry).toHaveBeenCalled()
  })

  test("le tri par défaut est affiché ; un clic l'inverse et part dans l'URL", async () => {
    const onQuery = vi.fn()
    const { lastUrl } = renderTable({ onQuery })
    const name = within(table()).getByRole("columnheader", { name: /Nom/ })
    expect(name).toHaveAttribute("aria-sort", "ascending")
    // Une colonne que l'API ne trie pas n'a pas de bouton.
    expect(
      within(table()).queryByRole("button", { name: /Ville/ })
    ).not.toBeInTheDocument()

    fireEvent.click(within(name).getByRole("button"))
    await waitFor(() => expect(lastUrl()).toBe("?orderDirection=desc"))
    expect(name).toHaveAttribute("aria-sort", "descending")
    expect(onQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderBy: "name", orderDirection: "desc" }),
      []
    )
  })

  test("trier une autre colonne ramène en page 1", async () => {
    const onQuery = vi.fn()
    const { lastUrl } = renderTable({ onQuery }, "?page=2")
    // Montrer la colonne de date (menu « Colonnes »), puis la trier.
    fireEvent.click(
      screen.getByRole("button", { name: LIST.table.columnsLabel })
    )
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Créé le" }))
    const createdAt = within(table()).getByRole("columnheader", {
      name: /Créé le/,
    })
    fireEvent.click(within(createdAt).getByRole("button"))
    await waitFor(() => expect(lastUrl()).toBe("?orderBy=createdAt"))
    expect(onQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, orderBy: "createdAt" }),
      []
    )
  })

  test("« Colonnes » masque une colonne", () => {
    renderTable()
    fireEvent.click(
      screen.getByRole("button", { name: LIST.table.columnsLabel })
    )
    const city = screen.getByRole("menuitemcheckbox", { name: "Ville" })
    expect(city).toHaveAttribute("aria-checked", "true")
    fireEvent.click(city)
    expect(within(table()).queryByText("Paleto")).not.toBeInTheDocument()
  })

  test("la recherche part dans l'URL et ramène en page 1", async () => {
    const { lastUrl } = renderTable({}, "?page=3")
    fireEvent.change(screen.getByRole("searchbox", { name: "Rechercher" }), {
      target: { value: "wes" },
    })
    await waitFor(() => expect(lastUrl()).toBe("?search=wes"))
  })

  test("sélection : une ligne, puis toute la page ; changer de page la vide", () => {
    const onQuery = vi.fn()
    renderTable({ onQuery })
    fireEvent.click(
      screen.getByRole("checkbox", { name: `${LIST.table.selectRow} Weston` })
    )
    expect(onQuery).toHaveBeenLastCalledWith(expect.anything(), ["a"])
    expect(bodyRows()[0]).toHaveAttribute("data-state", "selected")

    fireEvent.click(
      screen.getByRole("checkbox", { name: LIST.table.selectPage })
    )
    expect(onQuery).toHaveBeenLastCalledWith(expect.anything(), ["a", "b"])

    fireEvent.click(screen.getByRole("button", { name: LIST.pagination.next }))
    expect(onQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
      []
    )
  })

  test("ligne cliquable : clic et Entrée l'ouvrent, la case à cocher non", () => {
    const onRowClick = vi.fn()
    renderTable({ onRowClick })
    fireEvent.click(screen.getByText("Hunter"))
    expect(onRowClick).toHaveBeenCalledWith(ITEMS[1])

    fireEvent.keyDown(bodyRows()[0], { key: "Enter" })
    expect(onRowClick).toHaveBeenLastCalledWith(ITEMS[0])

    onRowClick.mockClear()
    fireEvent.click(
      screen.getByRole("checkbox", { name: `${LIST.table.selectRow} Weston` })
    )
    expect(onRowClick).not.toHaveBeenCalled()
  })

  test("`activeRowId` marque la ligne dont le détail est affiché, sans la cocher", () => {
    renderTable({ activeRowId: ITEMS[1].id })
    const rows = bodyRows()
    expect(rows[1]).toHaveAttribute("data-active", "true")
    expect(rows[1]).not.toHaveAttribute("data-state", "selected")
    expect(rows[0]).not.toHaveAttribute("data-active")
  })

  test("sans `activeRowId` (ou `null`), aucune ligne n'est marquée", () => {
    renderTable({ activeRowId: null })
    expect(bodyRows().some((row) => row.hasAttribute("data-active"))).toBe(
      false
    )
  })

  test("sans `onRowClick`, la ligne n'est pas focalisable", () => {
    renderTable()
    expect(bodyRows()[0]).not.toHaveAttribute("tabindex")
  })

  test("une page au-delà de la dernière ramène à la dernière", async () => {
    const { lastUrl } = renderTable({ pageCount: 2 }, "?page=5")
    await waitFor(() => expect(lastUrl()).toBe("?page=2"))
  })
})

describe("colonne d'actions", () => {
  test("un menu par ligne, avec les actions reçues ; une action absente est ignorée", () => {
    const onRowClick = vi.fn()
    renderTable({ withActions: true, onRowClick })

    fireEvent.click(screen.getByRole("button", { name: "Actions pour Hunter" }))
    expect(
      screen.getByRole("menuitem", { name: "Modifier" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Supprimer" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("menuitem", { name: "Modifier" }))
    expect(onEdit).toHaveBeenCalledWith("b")
    // Ni le bouton « ⋮ » ni l'action n'ouvrent la ligne.
    expect(onRowClick).not.toHaveBeenCalled()
  })

  test("la colonne d'actions n'est ni triable ni masquable", () => {
    renderTable({ withActions: true })
    fireEvent.click(
      screen.getByRole("button", { name: LIST.table.columnsLabel })
    )
    expect(
      screen.queryByRole("menuitemcheckbox", { name: LIST.table.actions })
    ).not.toBeInTheDocument()
  })

  test("sans action, rien n'est affiché", () => {
    const { container } = render(
      <DataTableRowActions label="Actions" actions={[false, null]} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
