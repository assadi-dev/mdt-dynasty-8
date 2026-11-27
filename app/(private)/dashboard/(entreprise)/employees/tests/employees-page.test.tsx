import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { LIST } from "@/constants/list"
import { Forbidden } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"

import { EmployeesPageClient } from "../components/employees-page-client"
import {
  fetchEmployeeCollectionApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"
import { fetchZoneCollectionApi } from "../services/zones.api"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  fetchEmployeeCollectionApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
}))

// Les zones du filtre « Zone » (et du champ « Affectation » du formulaire d'ajout) : une lecture simulée.
vi.mock("../services/zones.api", () => ({ fetchZoneCollectionApi: vi.fn() }))

// Les actions groupées ouvrent des fenêtres (testées à part, `delete-employees.test.tsx`) : ici on
// vérifie seulement qu'elles reçoivent la sélection.
const selectionActions = vi.hoisted(() => ({
  suspend: vi.fn(),
  lift: vi.fn(),
  assignZone: vi.fn(),
  remove: vi.fn(),
}))
vi.mock("../hooks/use-employees-selection-actions", () => ({
  useEmployeesSelectionActions: () => selectionActions,
}))

// Les actions d'une ligne non plus : on vérifie qu'elles reçoivent l'employé de la ligne.
const rowActions = vi.hoisted(() => ({
  edit: vi.fn(),
  changeRole: vi.fn(),
  assignZone: vi.fn(),
  changePhoto: vi.fn(),
  remove: vi.fn(),
  suspend: vi.fn(),
  lift: vi.fn(),
}))
vi.mock("../hooks/use-employee-row-actions", () => ({
  useEmployeeRowActions: () => rowActions,
}))

const ALL: EmployeeAbilities = {
  canCreate: true,
  canUpdate: true,
  canChangeRole: true,
  canSuspend: true,
  canLift: true,
  canDelete: true,
  canAssignZone: true,
  canChangePhoto: false,
}
const NONE: EmployeeAbilities = {
  canCreate: false,
  canUpdate: false,
  canChangeRole: false,
  canSuspend: false,
  canLift: false,
  canDelete: false,
  canAssignZone: false,
  canChangePhoto: false,
}

const fetchCollection = vi.mocked(fetchEmployeeCollectionApi)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const ZONES = [
  {
    id: "zone-nord",
    name: "Nord",
    description: null,
    createdAt: new Date("2026-11-09T10:00:00Z"),
    updatedAt: new Date("2026-11-09T10:00:00Z"),
  },
  {
    id: "zone-sud",
    name: "Sud",
    description: null,
    createdAt: new Date("2026-11-09T10:00:00Z"),
    updatedAt: new Date("2026-11-09T10:00:00Z"),
  },
]

// Le filtre propose tous les grades ; le formulaire d'ajout, les seuls `assignable`.
const GRADES = [
  {
    id: "r0",
    name: "Admin",
    level: 1,
    kind: "system" as const,
    assignable: false,
  },
  {
    id: "r1",
    name: "Patron",
    level: 2,
    kind: "default" as const,
    assignable: false,
  },
  {
    id: "r4",
    name: "Agent",
    level: 4,
    kind: "custom" as const,
    assignable: true,
  },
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
  zones: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r1", name: "Patron", level: 2, kind: "default" },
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

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage(searchParams = "", abilities: EmployeeAbilities = ALL) {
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
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <EmployeesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchGrades.mockResolvedValue(GRADES)
  fetchZones.mockResolvedValue({
    items: ZONES,
    total: ZONES.length,
    page: 1,
    pageSize: 100,
    pageCount: 1,
  })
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
    await within(table).findByText("Dominic Weston")
    // « Prénom Nom », et le monogramme suit le même ordre (DW, SH).
    expect(within(table).getByText("DW")).toBeInTheDocument()
    expect(within(table).getByText("SH")).toBeInTheDocument()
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

    expect(within(table).getByText("Selina Hunter")).toBeInTheDocument()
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
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    ).toBeInTheDocument()
  })

  test("la colonne « Zone », après « Grade » : les noms des zones de l'employé, ou « Non affecté » sans zone", async () => {
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [
        employee({
          zones: [
            { id: "zone-nord", name: "Nord" },
            { id: "zone-sud", name: "Sud" },
          ],
        }),
        employee({ id: "e2", firstName: "Selina", lastName: "Hunter" }),
      ],
    })
    renderPage()

    const table = await screen.findByRole("table", {
      name: EMPLOYEE.table.label,
    })
    await within(table).findByText("Dominic Weston")
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent ?? "")
    const position = (label: string) =>
      headers.findIndex((header) => header.includes(label))
    expect(position(EMPLOYEE.column.zone)).toBeGreaterThan(-1)
    expect(position(EMPLOYEE.column.zone)).toBe(
      position(EMPLOYEE.column.grade) + 1
    )
    expect(position(EMPLOYEE.column.zone)).toBeLessThan(
      position(EMPLOYEE.column.iban)
    )

    // Les zones, dans l'ordre, séparées par une virgule ; l'autre employé n'est affecté à aucune.
    expect(within(table).getByText("Nord, Sud")).toBeInTheDocument()
    expect(within(table).getAllByText(EMPLOYEE.noZone)).toHaveLength(1)
  })

  test("« Zone » est dans le menu « Colonnes » et se masque comme les autres", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()
    const table = await screen.findByRole("table", {
      name: EMPLOYEE.table.label,
    })
    await within(table).findByText("Dominic Weston")
    // Visible par défaut : les deux employés de la page ne sont affectés à aucune zone.
    expect(within(table).getAllByText(EMPLOYEE.noZone)).toHaveLength(2)

    fireEvent.click(
      screen.getByRole("button", { name: LIST.table.columnsLabel })
    )
    fireEvent.click(
      await screen.findByRole("menuitemcheckbox", {
        name: EMPLOYEE.column.zone,
      })
    )

    await waitFor(() =>
      expect(within(table).queryByText(EMPLOYEE.noZone)).not.toBeInTheDocument()
    )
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

  test("filtre « Zone » : plusieurs zones partent en `zoneIds`, et ramènent en page 1", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    const { lastUrl } = renderPage("?page=2")
    const filter = screen.getByRole("combobox", {
      name: EMPLOYEE.filter.zone.label,
    })
    // Les zones chargent : le filtre s'active.
    await waitFor(() => expect(filter).not.toHaveAttribute("data-disabled"))
    expect(filter).toHaveTextContent(EMPLOYEE.filter.zone.all)
    // Les zones se demandent par ordre alphabétique, en une page.
    expect(fetchZones.mock.calls[0][0]).toEqual({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: 100,
    })

    fireEvent.click(filter)
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Nord",
      "Sud",
    ])
    fireEvent.click(screen.getByRole("option", { name: "Nord" }))
    fireEvent.click(screen.getByRole("option", { name: "Sud" }))

    await waitFor(() => expect(lastUrl()).toBe("?zoneIds=zone-nord,zone-sud"))
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          zoneIds: ["zone-nord", "zone-sud"],
        }),
        expect.anything()
      )
    )
  })

  test("un lien avec des zones rouvre le filtre coché, et se combine avec le grade", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("?zoneIds=zone-sud&roleIds=r1")
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: EMPLOYEE.filter.zone.label })
      ).toHaveTextContent("Sud")
    )
    expect(fetchCollection).toHaveBeenCalledWith(
      expect.objectContaining({ zoneIds: ["zone-sud"], roleIds: ["r1"] }),
      expect.anything()
    )
  })

  test("décocher la dernière zone retire `zoneIds` de l'URL", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    const { lastUrl } = renderPage("?zoneIds=zone-nord")
    const filter = screen.getByRole("combobox", {
      name: EMPLOYEE.filter.zone.label,
    })
    await waitFor(() => expect(filter).toHaveTextContent("Nord"))
    fireEvent.click(filter)
    fireEvent.click(screen.getByRole("option", { name: "Nord" }))
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("sans `zone:read` (403) : pas de filtre « Zone », les autres filtres restent", async () => {
    fetchZones.mockRejectedValue(new Forbidden("zone:read"))
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()
    await screen.findByRole("table", { name: EMPLOYEE.table.label })
    await waitFor(() => expect(fetchZones).toHaveBeenCalled())
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", { name: EMPLOYEE.filter.zone.label })
      ).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("combobox", { name: EMPLOYEE.filter.grade.label })
    ).toBeInTheDocument()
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

  test("« Effacer les filtres » retire aussi les zones", async () => {
    fetchCollection.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 15,
      pageCount: 0,
    })
    const { lastUrl } = renderPage("?zoneIds=zone-nord,zone-sud")
    fireEvent.click(
      await screen.findByRole("button", { name: EMPLOYEE.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  // Un compte actif, un compte suspendu, une fiche sans compte.
  const ACTIVE = PAGE.items[0]
  const SUSPENDED = employee({
    id: "e3",
    firstName: "Marc",
    lastName: "Dupont",
    account: { ...ACTIVE.account!, id: "u3", suspended: true },
  })
  const NO_ACCOUNT = PAGE.items[1]
  const MIXED_PAGE = {
    ...PAGE,
    items: [ACTIVE, SUSPENDED, NO_ACCOUNT],
    total: 3,
  }

  const check = async (name: string) =>
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} ${name}`,
      })
    )
  const suspendButton = () =>
    screen.queryByRole("button", { name: EMPLOYEE.button.suspendMany })
  const liftButton = () =>
    screen.queryByRole("button", { name: EMPLOYEE.button.liftMany })

  test("sélection de comptes actifs : « Suspendre » et « Supprimer », pas « Lever la suspension »", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    await check("Dominic Weston")
    expect(await screen.findByText(/1\s+sélectionné$/)).toBeInTheDocument()

    expect(suspendButton()).toBeInTheDocument()
    expect(liftButton()).not.toBeInTheDocument()
    fireEvent.click(suspendButton()!)
    expect(selectionActions.suspend).toHaveBeenCalledWith([ACTIVE])
    expect(selectionActions.lift).not.toHaveBeenCalled()

    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.button.deleteMany })
    )
    expect(selectionActions.remove).toHaveBeenCalledWith([ACTIVE])
    // La fenêtre est ouverte par l'action (simulée ici) : la barre et la sélection restent.
    expect(screen.getByRole("toolbar")).toBeInTheDocument()
  })

  test("sélection de comptes suspendus : « Lever la suspension » et « Supprimer », pas « Suspendre »", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    await check("Marc Dupont")
    await screen.findByText(/1\s+sélectionné$/)

    expect(liftButton()).toBeInTheDocument()
    expect(suspendButton()).not.toBeInTheDocument()
    fireEvent.click(liftButton()!)
    expect(selectionActions.lift).toHaveBeenCalledWith([SUSPENDED])
    expect(selectionActions.suspend).not.toHaveBeenCalled()
    expect(
      screen.getByRole("button", { name: EMPLOYEE.button.deleteMany })
    ).toBeInTheDocument()
  })

  test("sélection mêlée : les deux actions, chacune ne reçoit que les employés qu'elle concerne ; « Supprimer » les reçoit tous", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    // Les lignes d'abord : la case « toute la page » existe déjà pendant le chargement.
    await screen.findByText("Marc Dupont")
    fireEvent.click(
      screen.getByRole("checkbox", { name: LIST.table.selectPage })
    )
    expect(await screen.findByText(/3\s+sélectionnés/)).toBeInTheDocument()

    expect(suspendButton()).toBeInTheDocument()
    expect(liftButton()).toBeInTheDocument()
    fireEvent.click(suspendButton()!)
    expect(selectionActions.suspend).toHaveBeenCalledWith([ACTIVE])
    fireEvent.click(liftButton()!)
    expect(selectionActions.lift).toHaveBeenCalledWith([SUSPENDED])
    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.button.deleteMany })
    )
    expect(selectionActions.remove).toHaveBeenCalledWith(MIXED_PAGE.items)
  })

  test("la barre suit la sélection : décocher le dernier compte suspendu retire « Lever la suspension »", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    await check("Dominic Weston")
    await check("Marc Dupont")
    expect(await screen.findByText(/2\s+sélectionnés/)).toBeInTheDocument()
    expect(suspendButton()).toBeInTheDocument()
    expect(liftButton()).toBeInTheDocument()

    await check("Marc Dupont")
    await waitFor(() => expect(liftButton()).not.toBeInTheDocument())
    expect(suspendButton()).toBeInTheDocument()
  })

  test("une fiche sans compte n'a rien à suspendre ni à rouvrir : seule « Supprimer » reste", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    await check("Selina Hunter")
    await screen.findByText(/1\s+sélectionné$/)

    expect(suspendButton()).not.toBeInTheDocument()
    expect(liftButton()).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: EMPLOYEE.button.deleteMany })
    ).toBeInTheDocument()
  })

  test("la sélection suit d'une page à l'autre : la barre le dit, les actions reçoivent les employés des deux pages", async () => {
    fetchCollection.mockImplementation(async (query) => {
      const page = Number(query?.page ?? 1)
      return {
        ...PAGE,
        items: page === 2 ? [SUSPENDED] : [ACTIVE],
        total: 2,
        page,
        pageCount: 2,
      }
    })
    renderPage()
    await check("Dominic Weston")

    fireEvent.click(screen.getByRole("button", { name: LIST.pagination.next }))
    await check("Marc Dupont")
    expect(
      await screen.findByText(/, dont 1 sur une autre page/)
    ).toBeInTheDocument()
    // Les actions se calculent sur les deux pages.
    fireEvent.click(suspendButton()!)
    expect(selectionActions.suspend).toHaveBeenCalledWith([ACTIVE])
    fireEvent.click(liftButton()!)
    expect(selectionActions.lift).toHaveBeenCalledWith([SUSPENDED])
    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.button.deleteMany })
    )
    expect(selectionActions.remove).toHaveBeenCalledWith([ACTIVE, SUSPENDED])

    fireEvent.click(
      screen.getByRole("button", { name: LIST.pagination.previous })
    )
    expect(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    ).toBeChecked()
  })

  test("la croix de la barre vide la sélection", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()
    const checkbox = await screen.findByRole("checkbox", {
      name: `${LIST.table.selectRow} Selina Hunter`,
    })
    fireEvent.click(checkbox)
    fireEvent.click(
      await screen.findByRole("button", { name: LIST.selection.clear })
    )
    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    expect(checkbox).not.toBeChecked()
  })

  test("une seule action permise : la barre n'a qu'elle", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...NONE, canSuspend: true, canLift: true })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    )
    expect(
      await screen.findByRole("button", { name: EMPLOYEE.button.suspendMany })
    ).toBeInTheDocument()
    expect(liftButton()).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.deleteMany })
    ).not.toBeInTheDocument()
  })

  test("sans droit de suspendre : ni « Suspendre » ni « Lever la suspension » dans la barre", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...NONE, canDelete: true })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    )
    await screen.findByRole("button", { name: EMPLOYEE.button.deleteMany })
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.suspendMany })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.liftMany })
    ).not.toBeInTheDocument()
  })

  test("« Changer la photo » n'est jamais une action groupée : la barre de sélection ne la propose pas", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...ALL, canChangePhoto: true })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    )
    await screen.findByRole("button", { name: EMPLOYEE.button.deleteMany })

    expect(
      within(screen.getByRole("toolbar")).queryByRole("button", {
        name: EMPLOYEE.rowAction.changePhoto,
      })
    ).not.toBeInTheDocument()
    expect(selectionActions).not.toHaveProperty("changePhoto")
  })

  test("la barre : « Affecter à un secteur » reçoit tous les employés cochés, avant « Supprimer »", async () => {
    fetchCollection.mockResolvedValue(MIXED_PAGE)
    renderPage()
    await check("Dominic Weston")
    await check("Selina Hunter")
    const bar = within(await screen.findByRole("toolbar"))
    const names = bar
      .getAllByRole("button")
      .map((button) => button.textContent ?? "")
      .filter((text) =>
        [EMPLOYEE.button.assignZoneMany, EMPLOYEE.button.deleteMany].includes(
          text as never
        )
      )
    expect(names).toEqual([
      EMPLOYEE.button.assignZoneMany,
      EMPLOYEE.button.deleteMany,
    ])
    fireEvent.click(
      bar.getByRole("button", { name: EMPLOYEE.button.assignZoneMany })
    )
    // Toutes les lignes cochées, comptes actifs ou non, avec ou sans compte : l'affectation est celle de la fiche.
    expect(selectionActions.assignZone).toHaveBeenCalledTimes(1)
    expect(selectionActions.assignZone.mock.calls[0][0]).toHaveLength(2)
    // La fenêtre est ouverte par l'action (simulée ici) : la barre et la sélection restent.
    expect(screen.getByRole("toolbar")).toBeInTheDocument()
  })

  test("avec le seul droit d'affecter : les cases et la barre existent, la barre n'a que « Affecter à un secteur »", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...NONE, canAssignZone: true })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    )
    expect(
      await screen.findByRole("button", {
        name: EMPLOYEE.button.assignZoneMany,
      })
    ).toBeInTheDocument()
    for (const label of [
      EMPLOYEE.button.suspendMany,
      EMPLOYEE.button.liftMany,
      EMPLOYEE.button.deleteMany,
    ]) {
      expect(
        screen.queryByRole("button", { name: label })
      ).not.toBeInTheDocument()
    }
  })

  test("sans le droit d'affecter (secteurs illisibles) : ni l'action de la barre ni celle de la ligne", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...ALL, canAssignZone: false })
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Dominic Weston`,
      })
    )
    await screen.findByRole("button", { name: EMPLOYEE.button.deleteMany })
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.assignZoneMany })
    ).not.toBeInTheDocument()
    cleanup()

    renderPage("", { ...ALL, canAssignZone: false })
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Dominic Weston`,
      })
    )
    await screen.findAllByRole("menuitem")
    expect(
      screen.queryByRole("menuitem", { name: EMPLOYEE.rowAction.assignZone })
    ).not.toBeInTheDocument()
  })

  test("sans droit de suspendre ni de supprimer : pas de cases à cocher", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", NONE)
    await screen.findByText("Dominic Weston")
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
  })

  test("filtre « Statut » : « Suspendus » part en `status` et ramène en page 1", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    const { lastUrl } = renderPage("?page=3")
    const filter = screen.getByRole("combobox", {
      name: EMPLOYEE.filter.status.label,
    })
    expect(filter).toHaveTextContent(EMPLOYEE.filter.status.all)

    press(filter)
    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent)
    ).toEqual([
      EMPLOYEE.filter.status.all,
      EMPLOYEE.filter.status.active,
      EMPLOYEE.filter.status.suspended,
    ])
    press(
      screen.getByRole("option", { name: EMPLOYEE.filter.status.suspended })
    )

    await waitFor(() => expect(lastUrl()).toBe("?status=suspended"))
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, status: "suspended" }),
        expect.anything()
      )
    )
  })

  test("« Tous » retire le filtre de statut", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    const { lastUrl } = renderPage("?status=active")
    const filter = screen.getByRole("combobox", {
      name: EMPLOYEE.filter.status.label,
    })
    expect(filter).toHaveTextContent(EMPLOYEE.filter.status.active)
    press(filter)
    press(
      await screen.findByRole("option", { name: EMPLOYEE.filter.status.all })
    )
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ status: expect.anything() }),
        expect.anything()
      )
    )
    expect(lastUrl()).toBe("")
    expect(filter).toHaveTextContent(EMPLOYEE.filter.status.all)
  })

  test("un compte suspendu est signalé dans la ligne", async () => {
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [
        employee({
          account: {
            id: "u1",
            email: "dominic.weston@dynasty8.us",
            suspended: true,
            role: null,
          },
        }),
      ],
      total: 1,
    })
    renderPage()
    expect(
      await screen.findByText(EMPLOYEE.account.suspended)
    ).toBeInTheDocument()
    expect(screen.queryByText(EMPLOYEE.account.active)).not.toBeInTheDocument()
  })

  test("« Ajouter un employé » ouvre la fenêtre d'ajout et son formulaire", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()
    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.button.create })
    )
    const dialog = await screen.findByRole("dialog", {
      name: EMPLOYEE.form.createTitle,
    })
    expect(
      within(dialog).getByText(EMPLOYEE.form.createDescription)
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: EMPLOYEE.button.next })
    ).toBeInTheDocument()
  })

  describe("menu « ⋮ » d'une ligne", () => {
    const openMenu = async (name: string) => {
      fireEvent.click(
        await screen.findByRole("button", {
          name: `${LIST.table.actionsFor} ${name}`,
        })
      )
      await screen.findAllByRole("menuitem")
    }
    const itemNames = () =>
      screen.getAllByRole("menuitem").map((item) => item.textContent)

    test("suspendre, attribuer un grade, affecter à un secteur, modifier, supprimer, dans cet ordre : la suppression est tout en bas", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage()
      await openMenu("Dominic Weston")
      expect(itemNames()).toEqual([
        EMPLOYEE.rowAction.suspend,
        EMPLOYEE.rowAction.changeRole,
        EMPLOYEE.rowAction.assignZone,
        EMPLOYEE.rowAction.edit,
        EMPLOYEE.rowAction.delete,
      ])
    })

    test("la suppression est toujours la dernière action, quels que soient les droits et l'état du compte", async () => {
      const [weston] = PAGE.items
      const suspended = {
        ...weston,
        account: { ...weston.account!, suspended: true },
      }
      const combinations = [
        { abilities: ALL, employee: weston },
        { abilities: ALL, employee: suspended },
        {
          abilities: { ...NONE, canDelete: true, canUpdate: true },
          employee: weston,
        },
        {
          abilities: {
            ...NONE,
            canDelete: true,
            canSuspend: true,
            canLift: true,
          },
          employee: weston,
        },
        {
          abilities: {
            ...NONE,
            canDelete: true,
            canSuspend: true,
            canLift: true,
          },
          employee: suspended,
        },
        { abilities: { ...NONE, canDelete: true }, employee: weston },
        // Avec « Changer la photo », la suppression reste dernière.
        { abilities: { ...ALL, canChangePhoto: true }, employee: weston },
        {
          abilities: { ...NONE, canDelete: true, canChangePhoto: true },
          employee: weston,
        },
      ]
      for (const { abilities, employee } of combinations) {
        fetchCollection.mockResolvedValue({ ...PAGE, items: [employee] })
        renderPage("", abilities)
        await openMenu("Dominic Weston")
        const names = itemNames()
        expect(names.at(-1)).toBe(EMPLOYEE.rowAction.delete)
        expect(
          names.filter((name) => name === EMPLOYEE.rowAction.delete)
        ).toHaveLength(1)
        cleanup()
      }
    })

    test("chaque action reçoit l'employé de la ligne (simulées ici ; la fenêtre est testée à part)", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage()
      const [weston] = PAGE.items
      for (const [label, action] of [
        [EMPLOYEE.rowAction.edit, rowActions.edit],
        [EMPLOYEE.rowAction.changeRole, rowActions.changeRole],
        [EMPLOYEE.rowAction.delete, rowActions.remove],
        [EMPLOYEE.rowAction.suspend, rowActions.suspend],
      ] as const) {
        await openMenu("Dominic Weston")
        fireEvent.click(screen.getByRole("menuitem", { name: label }))
        expect(action).toHaveBeenCalledWith(weston)
        await waitFor(() =>
          expect(screen.queryByRole("menuitem")).not.toBeInTheDocument()
        )
      }
    })

    describe("« Changer la photo »", () => {
      // Elle exige `employee:update-photo` (que `employee:*` accorde aussi) ou le rôle système : `canChangePhoto`.
      // Chacun change sa propre photo depuis « Mon profil », sans permission.
      test("avec `employee:update-photo` : sur toutes les lignes, juste avant « Modifier »", async () => {
        fetchCollection.mockResolvedValue(PAGE)
        renderPage("", { ...ALL, canChangePhoto: true })

        await openMenu("Dominic Weston")
        expect(itemNames()).toEqual([
          EMPLOYEE.rowAction.suspend,
          EMPLOYEE.rowAction.changeRole,
          EMPLOYEE.rowAction.assignZone,
          EMPLOYEE.rowAction.changePhoto,
          EMPLOYEE.rowAction.edit,
          EMPLOYEE.rowAction.delete,
        ])
        fireEvent.keyDown(document.activeElement ?? document.body, {
          key: "Escape",
        })
        await waitFor(() =>
          expect(screen.queryByRole("menuitem")).not.toBeInTheDocument()
        )

        // Une fiche sans compte : pas de suspension ni de grade, mais sa photo se change.
        await openMenu("Selina Hunter")
        expect(itemNames()).toEqual([
          EMPLOYEE.rowAction.assignZone,
          EMPLOYEE.rowAction.changePhoto,
          EMPLOYEE.rowAction.edit,
          EMPLOYEE.rowAction.delete,
        ])
      })

      test("sans la permission : absente, même avec tous les autres droits", async () => {
        fetchCollection.mockResolvedValue(PAGE)
        renderPage("", { ...ALL, canChangePhoto: false })
        await openMenu("Dominic Weston")
        expect(itemNames()).not.toContain(EMPLOYEE.rowAction.changePhoto)
      })

      test("seule action permise : le menu n'a qu'elle (la colonne d'actions existe pour elle)", async () => {
        fetchCollection.mockResolvedValue(PAGE)
        renderPage("", { ...NONE, canChangePhoto: true })
        await openMenu("Dominic Weston")
        expect(itemNames()).toEqual([EMPLOYEE.rowAction.changePhoto])
      })

      test("elle reçoit l'employé de la ligne", async () => {
        fetchCollection.mockResolvedValue(PAGE)
        renderPage("", { ...NONE, canChangePhoto: true })
        await openMenu("Dominic Weston")
        fireEvent.click(
          screen.getByRole("menuitem", { name: EMPLOYEE.rowAction.changePhoto })
        )
        expect(rowActions.changePhoto).toHaveBeenCalledWith(PAGE.items[0])
      })
    })

    test("« Affecter à un secteur » reçoit l'employé de la ligne", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage()
      await openMenu("Dominic Weston")
      fireEvent.click(
        screen.getByRole("menuitem", { name: EMPLOYEE.rowAction.assignZone })
      )
      expect(rowActions.assignZone).toHaveBeenCalledWith(PAGE.items[0])
    })

    test("une fiche sans compte n'a pas de compte à suspendre", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage()
      await openMenu("Selina Hunter")
      // L'affectation, elle, ne dépend pas du compte : elle reste proposée.
      expect(itemNames()).toEqual([
        EMPLOYEE.rowAction.assignZone,
        EMPLOYEE.rowAction.edit,
        EMPLOYEE.rowAction.delete,
      ])
    })

    test("un compte déjà suspendu ne propose plus « Suspendre » mais « Lever la suspension », qui reçoit l'employé de la ligne", async () => {
      const [weston] = PAGE.items
      const suspended = {
        ...weston,
        account: { ...weston.account!, suspended: true },
      }
      fetchCollection.mockResolvedValue({ ...PAGE, items: [suspended] })
      renderPage()
      await openMenu("Dominic Weston")
      expect(itemNames()).toEqual([
        EMPLOYEE.rowAction.lift,
        EMPLOYEE.rowAction.changeRole,
        EMPLOYEE.rowAction.assignZone,
        EMPLOYEE.rowAction.edit,
        EMPLOYEE.rowAction.delete,
      ])
      fireEvent.click(
        screen.getByRole("menuitem", { name: EMPLOYEE.rowAction.lift })
      )
      expect(rowActions.lift).toHaveBeenCalledWith(suspended)
    })

    test("« Lever la suspension » suit le droit de suspendre et n'existe pas pour un compte actif", async () => {
      const [weston] = PAGE.items
      fetchCollection.mockResolvedValue({
        ...PAGE,
        items: [
          { ...weston, account: { ...weston.account!, suspended: true } },
        ],
      })
      renderPage("", { ...NONE, canUpdate: true })
      await openMenu("Dominic Weston")
      expect(itemNames()).toEqual([EMPLOYEE.rowAction.edit])
    })

    test("« Attribuer un grade » suit `account:assign-role` seul et n'existe pas pour une fiche sans compte", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage("", { ...NONE, canChangeRole: true })
      await openMenu("Dominic Weston")
      expect(itemNames()).toEqual([EMPLOYEE.rowAction.changeRole])
      cleanup()

      renderPage("", { ...NONE, canChangeRole: true })
      // Selina Hunter n'a pas de compte, donc pas de grade : son menu n'a rien à proposer, le
      // bouton « ⋮ » n'est pas rendu.
      await screen.findByText("Selina Hunter")
      expect(
        screen.queryByRole("button", {
          name: `${LIST.table.actionsFor} Selina Hunter`,
        })
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole("button", {
          name: `${LIST.table.actionsFor} Dominic Weston`,
        })
      ).toBeInTheDocument()
    })

    test("une action refusée par les droits est omise", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage("", {
        ...NONE,
        canUpdate: true,
        canSuspend: true,
        canLift: true,
      })
      await openMenu("Dominic Weston")
      expect(itemNames()).toEqual([
        EMPLOYEE.rowAction.suspend,
        EMPLOYEE.rowAction.edit,
      ])
    })

    test("sans aucun droit d'action : pas de colonne d'actions", async () => {
      fetchCollection.mockResolvedValue(PAGE)
      renderPage("", NONE)
      await screen.findByText("Dominic Weston")
      expect(
        screen.queryByRole("button", {
          name: `${LIST.table.actionsFor} Dominic Weston`,
        })
      ).not.toBeInTheDocument()
    })
  })

  test("« Ajouter un employé » est tout à droite de la barre, après « Colonnes »", () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage()
    const create = screen.getByRole("button", { name: EMPLOYEE.button.create })
    const columns = screen.getByRole("button", {
      name: LIST.table.columnsLabel,
    })
    expect(
      columns.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(create.parentElement?.lastElementChild).toBe(create)
  })

  test("sans droit de création : pas de bouton « Ajouter un employé »", async () => {
    fetchCollection.mockResolvedValue(PAGE)
    renderPage("", { ...ALL, canCreate: false })
    await screen.findByText("Dominic Weston")
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.create })
    ).not.toBeInTheDocument()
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
