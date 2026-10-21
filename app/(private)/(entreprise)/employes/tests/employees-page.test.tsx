import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import { LIST } from "@/constants/list"
import type { Employee } from "@/features/employees/dto/schema"

import { EmployeesPageClient } from "../components/employees-page-client"
import {
  fetchEmployeeCollectionApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"

vi.mock("../services/employees.api", () => ({
  fetchEmployeeCollectionApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
}))

const fetchCollection = vi.mocked(fetchEmployeeCollectionApi)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)

const GRADES = [
  { id: "r0", name: "Admin", rank: 1, kind: "system" as const },
  { id: "r1", name: "Patron", rank: 2, kind: "default" as const },
  { id: "r4", name: "Agent", rank: 4, kind: "custom" as const },
]

const employee = (overrides: Partial<Employee>): Employee => ({
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "assadi",
  sectors: ["Vinewood"],
  photoId: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    role: { id: "r1", name: "Patron", rank: 2, kind: "default" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const PAGE = {
  items: [
    employee({}),
    employee({
      id: "e2",
      firstName: "Selina",
      lastName: "Hunter",
      iban: "",
      account: null,
    }),
  ],
  total: 2,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

function renderPage(searchParams = "") {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <EmployeesPageClient />
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchGrades.mockResolvedValue(GRADES)
})

describe("EmployeesPageClient", () => {
  test("demande la première page, les plus récents d'abord, et affiche les employés", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()

    // Premier chargement : le squelette.
    expect(screen.getAllByTestId("data-table-skeleton-row")).toHaveLength(5)

    const table = await screen.findByRole("table", {
      name: EMPLOYEE.table.label,
    })
    await within(table).findByText("Weston Dominic")
    expect(fetchCollection).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 15,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      expect.anything()
    )
    // « Ajouté le » porte le tri par défaut.
    expect(
      within(table).getByRole("columnheader", {
        name: new RegExp(EMPLOYEE.column.createdAt),
      })
    ).toHaveAttribute("aria-sort", "descending")

    expect(within(table).getByText("Hunter Selina")).toBeInTheDocument()
    expect(within(table).getByText(EMPLOYEE.account.active)).toBeInTheDocument()
    expect(within(table).getByText(EMPLOYEE.account.none)).toBeInTheDocument()
    expect(within(table).getByText("Patron")).toBeInTheDocument()
    expect(within(table).getByText(EMPLOYEE.noGrade)).toBeInTheDocument()
    // Pas de colonne Secteurs ; « Modifié le » est masquée par défaut.
    expect(within(table).queryByText(/Secteurs/i)).not.toBeInTheDocument()
    expect(
      within(table).queryByText(EMPLOYEE.column.updatedAt)
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("checkbox", {
        name: `${LIST.table.selectRow} Weston Dominic`,
      })
    ).toBeInTheDocument()
  })

  test("l'état de l'URL devient la requête", async () => {
    fetchCollection.mockResolvedValue({ ...PAGE, page: 2, pageCount: 2 })
    renderPage(
      "?page=2&pageSize=30&search=wes&orderBy=createdAt&orderDirection=desc"
    )
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenCalledWith(
        {
          page: 2,
          pageSize: 30,
          search: "wes",
          orderBy: "createdAt",
          orderDirection: "desc",
        },
        expect.anything()
      )
    )
  })

  test("filtre « Grade » : plusieurs grades partent en `roleIds`, et ramènent en page 1", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    const { lastUrl } = renderPage("?page=2")
    const filter = screen.getByRole("combobox", {
      name: EMPLOYEE.filter.grade.label,
    })
    // Les grades chargent : le filtre s'active.
    await waitFor(() => expect(filter).not.toHaveAttribute("data-disabled"))
    expect(filter).toHaveTextContent(EMPLOYEE.filter.grade.all)

    fireEvent.click(filter)
    // Du plus haut rang au plus bas, comme l'API les rend.
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Admin",
      "Patron",
      "Agent",
    ])
    fireEvent.click(screen.getByRole("option", { name: "Patron" }))
    fireEvent.click(screen.getByRole("option", { name: "Agent" }))

    await waitFor(() => expect(lastUrl()).toBe("?roleIds=r1,r4"))
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, roleIds: ["r1", "r4"] }),
        expect.anything()
      )
    )
  })

  test("un lien avec des grades rouvre le filtre coché", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("?roleIds=r1")
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: EMPLOYEE.filter.grade.label })
      ).toHaveTextContent("Patron")
    )
    expect(fetchCollection).toHaveBeenCalledWith(
      expect.objectContaining({ roleIds: ["r1"] }),
      expect.anything()
    )
  })

  test("un filtre qui ne laisse personne : « Effacer les filtres »", async () => {
    fetchCollection.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 15,
      pageCount: 0,
    })
    const { lastUrl } = renderPage("?roleIds=r4&search=zzz")
    fireEvent.click(
      await screen.findByRole("button", { name: EMPLOYEE.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("aucun employé : l'état vide", async () => {
    fetchCollection.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 15,
      pageCount: 0,
    })
    renderPage()
    expect(await screen.findByText(EMPLOYEE.empty.title)).toBeInTheDocument()
  })

  test("échec du chargement : « Réessayer »", async () => {
    fetchCollection.mockRejectedValue(new Error("boom"))
    renderPage()
    expect(
      await screen.findByRole("button", { name: LIST.error.retry })
    ).toBeInTheDocument()
  })
})
