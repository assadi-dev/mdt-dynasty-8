import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  act,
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
import { NotFound } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { EmployeesPageClient } from "../components/employees-page-client"
import { EMPLOYEE_PANEL_MEDIA } from "../hooks/use-employee-panel"
import {
  fetchEmployeeApi,
  fetchEmployeeCollectionApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"
import type { EmployeeAbilities } from "../types/employee"

vi.mock("../services/employees.api", () => ({
  fetchEmployeeApi: vi.fn(),
  fetchEmployeeCollectionApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

// Les fenêtres (modifier, supprimer) sont testées à part : on vérifie que le panneau les demande,
// avec l'employé affiché.
const selectionActions = vi.hoisted(() => ({
  suspend: vi.fn(),
  remove: vi.fn(),
}))
vi.mock("../hooks/use-employees-selection-actions", () => ({
  useEmployeesSelectionActions: () => selectionActions,
}))
const rowActions = vi.hoisted(() => ({
  edit: vi.fn(),
  changePhoto: vi.fn(),
  remove: vi.fn(),
  suspend: vi.fn(),
}))
vi.mock("../hooks/use-employee-row-actions", () => ({
  useEmployeeRowActions: () => rowActions,
}))

// jsdom n'a pas de `matchMedia` : on simule l'écran. `screenState.wide` dit si la vue est large
// (`EMPLOYEE_PANEL_MEDIA`) ; `resize` le change et prévient les écouteurs, comme le navigateur.
const screenState = { wide: true, listeners: new Set<() => void>() }
function stubMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      get matches() {
        return query === EMPLOYEE_PANEL_MEDIA && screenState.wide
      },
      media: query,
      addEventListener: (_type: string, listener: () => void) =>
        screenState.listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) =>
        screenState.listeners.delete(listener),
    }),
  })
}
const resize = (wide: boolean) =>
  act(() => {
    screenState.wide = wide
    screenState.listeners.forEach((listener) => listener())
  })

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

const fetchEmployee = vi.mocked(fetchEmployeeApi)
const fetchCollection = vi.mocked(fetchEmployeeCollectionApi)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)

const employee = (overrides: Partial<Employee> = {}): Employee => ({
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-1728",
  iban: "068nof",
  sectors: [],
  zones: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r4", name: "Agent immobilier", level: 4, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const DOMINIC = employee()
const SELINA = employee({
  id: "e2",
  firstName: "Selina",
  lastName: "Hunter",
  gender: "female",
  phone: "555-0202",
  iban: "",
  account: null,
})

function renderPage(
  searchParams = "",
  abilities: EmployeeAbilities = ALL,
  items: Employee[] = [DOMINIC, SELINA]
) {
  fetchCollection.mockResolvedValue({
    items,
    total: items.length,
    page: 1,
    pageSize: 15,
    pageCount: 1,
  })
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
        <ModalProvider>
          <EmployeesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

const trigger = (name: string) =>
  screen.findByRole("button", { name: `${EMPLOYEE.detail.open} ${name}` })
const panel = (name: string) =>
  screen.findByRole("complementary", {
    name: `${EMPLOYEE.detail.panelLabel} ${name}`,
  })

beforeEach(() => {
  vi.resetAllMocks()
  screenState.wide = true
  screenState.listeners.clear()
  stubMatchMedia()
  fetchGrades.mockResolvedValue([])
  fetchEmployee.mockImplementation(async (id) =>
    id === SELINA.id ? SELINA : DOMINIC
  )
})

describe("vue mobile : panneau désactivé", () => {
  const openButtons = () =>
    screen.queryAllByRole("button", {
      name: new RegExp(`^${EMPLOYEE.detail.open}`),
    })

  test("sous `sm` : le nom et l'avatar sont du texte, pas des boutons", async () => {
    screenState.wide = false
    renderPage()
    expect(await screen.findByText("Dominic Weston")).toBeInTheDocument()
    expect(openButtons()).toHaveLength(0)
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
  })

  test("sous `sm`, un lien avec `?employee=` n'ouvre rien et ne lit aucune fiche", async () => {
    screenState.wide = false
    renderPage("?employee=e1")
    expect(await screen.findByText("Dominic Weston")).toBeInTheDocument()
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    expect(fetchEmployee).not.toHaveBeenCalled()
  })

  test("à partir de `sm` : chaque ligne a son bouton", async () => {
    renderPage()
    await trigger("Dominic Weston")
    expect(openButtons()).toHaveLength(2)
  })

  test("redimensionner : le panneau se ferme sous `sm` (l'URL le garde) et revient en élargissant", async () => {
    renderPage("?employee=e1")
    await panel("Dominic Weston")

    await resize(false)
    await waitFor(() =>
      expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    )
    expect(openButtons()).toHaveLength(0)

    await resize(true)
    await panel("Dominic Weston")
    expect(openButtons()).toHaveLength(2)
  })
})

describe("panneau de détail d'un employé", () => {
  test("fermé tant qu'on ne clique pas : aucune fiche n'est lue", async () => {
    renderPage()
    await trigger("Dominic Weston")
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    expect(fetchEmployee).not.toHaveBeenCalled()
  })

  test("un clic sur l'avatar et le nom l'ouvre : fiche lue, ligne marquée, id dans l'URL", async () => {
    const { lastUrl } = renderPage()
    const button = await trigger("Dominic Weston")
    fireEvent.click(button)

    const aside = await panel("Dominic Weston")
    expect(fetchEmployee).toHaveBeenCalledWith("e1", expect.anything())
    expect(lastUrl()).toBe("?employee=e1")
    expect(
      within(aside).getByRole("heading", { name: "Dominic Weston", level: 2 })
    ).toBeInTheDocument()
    expect(within(aside).getByText("Agent immobilier")).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.gender.male)).toBeInTheDocument()

    // La ligne dit qu'elle est affichée ; les autres non. Le bouton reste le même nœud (la cellule
    // n'est pas remontée : le focus n'est pas perdu).
    expect(button.closest("tr")).toHaveAttribute("data-active", "true")
    expect(await trigger("Dominic Weston")).toBe(button)
    expect((await trigger("Selina Hunter")).closest("tr")).not.toHaveAttribute(
      "data-active"
    )
  })

  test("le panneau prend le focus à l'ouverture", async () => {
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    const aside = await panel("Dominic Weston")
    await waitFor(() => expect(aside).toHaveFocus())
  })

  describe("portrait", () => {
    const PHOTO = "https://stockage.test/photos/weston.jpg?signature=abc"
    const portrait = (aside: HTMLElement) =>
      aside.querySelector<HTMLImageElement>("header img")

    test("avec une photo : l'image remplit la zone, centrée et recadrée, à la place du monogramme", async () => {
      fetchEmployee.mockResolvedValue(employee({ photoUrl: PHOTO }))
      renderPage()
      fireEvent.click(await trigger("Dominic Weston"))
      const aside = await panel("Dominic Weston")

      await waitFor(() => expect(portrait(aside)).toBeInTheDocument())
      const image = portrait(aside)!
      expect(image).toHaveAttribute("src", PHOTO)
      expect(image).toHaveClass("object-cover", "object-center", "size-full")
      expect(within(aside).queryByText("DW")).not.toBeInTheDocument()
    })

    test("sans photo : le monogramme, pas d'image", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      expect(portrait(aside)).not.toBeInTheDocument()
      expect(within(aside).getByText("DW")).toBeInTheDocument()
    })

    test("une image qui ne se charge pas : le monogramme revient", async () => {
      fetchEmployee.mockResolvedValue(employee({ photoUrl: PHOTO }))
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      await waitFor(() => expect(portrait(aside)).toBeInTheDocument())

      fireEvent.error(portrait(aside)!)
      await waitFor(() => expect(portrait(aside)).not.toBeInTheDocument())
      expect(within(aside).getByText("DW")).toBeInTheDocument()
    })
  })

  test("coordonnées et compte de connexion", async () => {
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    const aside = await panel("Dominic Weston")

    expect(within(aside).getByText(EMPLOYEE.detail.contact)).toBeInTheDocument()
    expect(within(aside).getByText("555-1728")).toBeInTheDocument()
    expect(within(aside).getByText("068nof")).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.detail.account)).toBeInTheDocument()
    expect(
      within(aside).getByText("dominic.weston@dynasty8.us")
    ).toBeInTheDocument()
    expect(
      within(aside).getByText(EMPLOYEE.detail.accountActive)
    ).toBeInTheDocument()
    expect(
      within(aside).getByText(EMPLOYEE.detail.accountHint)
    ).toBeInTheDocument()
    // Les secteurs ne sont pas exploités dans cette version.
    expect(within(aside).queryByText(/secteurs/i)).not.toBeInTheDocument()
  })

  test("l'affectation : « Non affecté » sans zone, « Zone » pour une seule, « Zones » pour plusieurs", async () => {
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    let aside = await panel("Dominic Weston")
    expect(
      within(aside).getByText(EMPLOYEE.detail.assignment)
    ).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.detail.zone)).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.noZone)).toBeInTheDocument()
    // Une seule zone.
    fetchEmployee.mockResolvedValue(
      employee({ zones: [{ id: "zone-nord", name: "Nord" }] })
    )
    fireEvent.click(await trigger("Selina Hunter"))
    aside = await panel("Dominic Weston")
    expect(await within(aside).findByText("Nord")).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.detail.zone)).toBeInTheDocument()
    expect(within(aside).queryByText(EMPLOYEE.noZone)).not.toBeInTheDocument()
  })

  test("plusieurs zones : leurs noms à la suite, dans l'ordre, sous l'intitulé « Zones »", async () => {
    fetchEmployee.mockResolvedValue(
      employee({
        zones: [
          { id: "zone-nord", name: "Nord" },
          { id: "zone-sud", name: "Sud" },
        ],
      })
    )
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    const aside = await panel("Dominic Weston")

    expect(await within(aside).findByText("Nord, Sud")).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.detail.zones)).toBeInTheDocument()
    expect(within(aside).queryByText(EMPLOYEE.noZone)).not.toBeInTheDocument()
  })

  test("un compte suspendu est signalé (la fiche lue remplace la ligne de la liste)", async () => {
    fetchEmployee.mockResolvedValue(
      employee({ account: { ...DOMINIC.account!, suspended: true } })
    )
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    const aside = await panel("Dominic Weston")
    expect(
      await within(aside).findByText(EMPLOYEE.detail.accountSuspended)
    ).toBeInTheDocument()
    expect(
      within(aside).queryByText(EMPLOYEE.detail.accountActive)
    ).not.toBeInTheDocument()
  })

  test("sans compte ni IBAN : le dit, et il n'y a rien à copier", async () => {
    renderPage()
    fireEvent.click(await trigger("Selina Hunter"))
    const aside = await panel("Selina Hunter")

    expect(
      within(aside).getByText(EMPLOYEE.detail.noAccount)
    ).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.noGrade)).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.gender.female)).toBeInTheDocument()
    expect(within(aside).getByText(EMPLOYEE.noValue)).toBeInTheDocument()
    expect(
      within(aside).getByRole("button", { name: EMPLOYEE.detail.copyPhone })
    ).toBeInTheDocument()
    expect(
      within(aside).queryByRole("button", { name: EMPLOYEE.detail.copyIban })
    ).not.toBeInTheDocument()
  })

  test("la ligne de la liste s'affiche tout de suite, avant la réponse de la fiche", async () => {
    fetchEmployee.mockReturnValue(new Promise(() => {}))
    renderPage()
    fireEvent.click(await trigger("Dominic Weston"))
    const aside = await panel("Dominic Weston")
    expect(within(aside).getByText("555-1728")).toBeInTheDocument()
  })

  test("la fiche pas encore chargée (lien direct) : un squelette annoncé, pas de nom", async () => {
    fetchEmployee.mockReturnValue(new Promise(() => {}))
    renderPage("?employee=inconnu-de-la-page")
    const aside = await screen.findByRole("complementary", {
      name: EMPLOYEE.detail.loading,
    })
    expect(aside).toHaveAttribute("aria-busy", "true")
    expect(
      within(aside).getByRole("button", { name: EMPLOYEE.detail.close })
    ).toBeInTheDocument()
  })

  test("un lien avec `?employee=` rouvre le panneau, sans lui prendre le focus", async () => {
    renderPage("?employee=e1")
    const aside = await panel("Dominic Weston")
    expect(fetchEmployee).toHaveBeenCalledWith("e1", expect.anything())
    expect(aside).not.toHaveFocus()
    expect((await trigger("Dominic Weston")).closest("tr")).toHaveAttribute(
      "data-active",
      "true"
    )
  })

  test("un autre employé remplace la fiche affichée", async () => {
    const { lastUrl } = renderPage("?employee=e1")
    await panel("Dominic Weston")
    fireEvent.click(await trigger("Selina Hunter"))

    await panel("Selina Hunter")
    expect(lastUrl()).toBe("?employee=e2")
    expect(screen.getAllByRole("complementary")).toHaveLength(1)
  })

  test("la croix ferme le panneau, retire l'id de l'URL et rend le focus à l'avatar", async () => {
    const { lastUrl } = renderPage()
    const button = await trigger("Dominic Weston")
    fireEvent.click(button)
    const aside = await panel("Dominic Weston")

    fireEvent.click(
      within(aside).getByRole("button", { name: EMPLOYEE.detail.close })
    )
    await waitFor(() =>
      expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    )
    expect(lastUrl()).toBe("")
    expect(button).toHaveFocus()
    expect(button.closest("tr")).not.toHaveAttribute("data-active")
  })

  test("Échap ferme le panneau", async () => {
    renderPage("?employee=e1")
    const aside = await panel("Dominic Weston")
    fireEvent.keyDown(aside, { key: "Escape" })
    await waitFor(() =>
      expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    )
  })

  describe("copier", () => {
    const writeText = vi.fn()
    beforeEach(() => {
      writeText.mockReset().mockResolvedValue(undefined)
      Object.assign(navigator, { clipboard: { writeText } })
    })

    test("le téléphone et l'IBAN partent dans le presse-papiers, avec un toast", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")

      await act(async () => {
        fireEvent.click(
          within(aside).getByRole("button", { name: EMPLOYEE.detail.copyPhone })
        )
      })
      expect(writeText).toHaveBeenLastCalledWith("555-1728")
      expect(toast.success).toHaveBeenLastCalledWith({
        title: EMPLOYEE.success.copyPhone,
      })

      await act(async () => {
        fireEvent.click(
          within(aside).getByRole("button", { name: EMPLOYEE.detail.copyIban })
        )
      })
      expect(writeText).toHaveBeenLastCalledWith("068nof")
      expect(toast.success).toHaveBeenLastCalledWith({
        title: EMPLOYEE.success.copyIban,
      })
    })

    test("l'email du compte se copie d'un clic, avec un toast « Email copié. »", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")

      // Tout le côté gauche de la zone est le bouton : l'icône et l'email, nommé d'après l'email.
      const copyEmail = within(aside).getByRole("button", {
        name: `${EMPLOYEE.detail.copyEmail} dominic.weston@dynasty8.us`,
      })
      expect(copyEmail).toHaveTextContent("dominic.weston@dynasty8.us")
      expect(copyEmail).toHaveAttribute("type", "button")

      await act(async () => {
        fireEvent.click(copyEmail)
      })
      expect(writeText).toHaveBeenLastCalledWith("dominic.weston@dynasty8.us")
      expect(toast.success).toHaveBeenLastCalledWith({
        title: EMPLOYEE.success.copyEmail,
      })
      expect(EMPLOYEE.success.copyEmail).toBe("Email copié.")
    })

    test("l'état du compte n'est pas dans le bouton : seul l'email se copie", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      const copyEmail = within(aside).getByRole("button", {
        name: new RegExp(EMPLOYEE.detail.copyEmail),
      })
      expect(copyEmail).not.toHaveTextContent(EMPLOYEE.detail.accountActive)
      expect(copyEmail).not.toHaveTextContent(EMPLOYEE.detail.accountSuspended)
      expect(
        within(aside).getByText(EMPLOYEE.detail.accountActive)
      ).toBeVisible()
    })

    test("l'email : une copie refusée par le navigateur donne un toast d'erreur, pas de succès", async () => {
      writeText.mockRejectedValue(new Error("refusé"))
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      await act(async () => {
        fireEvent.click(
          within(aside).getByRole("button", {
            name: new RegExp(EMPLOYEE.detail.copyEmail),
          })
        )
      })
      expect(toast.error).toHaveBeenCalledWith({ title: EMPLOYEE.error.copy })
      expect(toast.success).not.toHaveBeenCalled()
    })

    test("l'info-bulle « Copier » s'ouvre au survol de la zone email", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      const copyEmail = within(aside).getByRole("button", {
        name: new RegExp(EMPLOYEE.detail.copyEmail),
      })
      expect(
        screen.queryByText(EMPLOYEE.detail.copyTooltip, {
          selector: '[data-slot="tooltip-content"]',
        })
      ).not.toBeInTheDocument()

      // Base UI n'ouvre l'info-bulle qu'au survol d'une souris (`pointerType`), pas d'un doigt.
      const mouse = { pointerType: "mouse" }
      fireEvent.pointerEnter(copyEmail, mouse)
      fireEvent.mouseEnter(copyEmail)
      fireEvent.pointerMove(copyEmail, mouse)
      fireEvent.mouseMove(copyEmail)

      const tooltip = await screen.findByText(
        EMPLOYEE.detail.copyTooltip,
        { selector: '[data-slot="tooltip-content"]' },
        { timeout: 3000 }
      )
      expect(tooltip).toHaveTextContent(/^Copier$/)
    })

    test("une copie refusée par le navigateur : toast d'erreur", async () => {
      writeText.mockRejectedValue(new Error("refusé"))
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      await act(async () => {
        fireEvent.click(
          within(aside).getByRole("button", { name: EMPLOYEE.detail.copyPhone })
        )
      })
      expect(toast.error).toHaveBeenCalledWith({ title: EMPLOYEE.error.copy })
    })
  })

  describe("actions", () => {
    test("« Modifier la fiche » demande la fenêtre avec l'employé affiché", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      fireEvent.click(
        within(aside).getByRole("button", { name: EMPLOYEE.detail.edit })
      )
      expect(rowActions.edit).toHaveBeenCalledWith(DOMINIC)
    })

    test("« Supprimer l'employé » demande la confirmation ; une fois supprimé, le panneau se ferme", async () => {
      renderPage("?employee=e1")
      const aside = await panel("Dominic Weston")
      fireEvent.click(
        within(aside).getByRole("button", { name: EMPLOYEE.detail.delete })
      )
      expect(rowActions.remove).toHaveBeenCalledWith(
        DOMINIC,
        expect.any(Function)
      )
      // La confirmation, une fois validée, appelle ce rappel.
      const onDeleted = rowActions.remove.mock.calls[0][1] as () => void
      await act(async () => onDeleted())
      await waitFor(() =>
        expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
      )
    })

    describe("« Changer la photo »", () => {
      const button = (aside: HTMLElement) =>
        within(aside).queryByRole("button", {
          name: EMPLOYEE.detail.changePhoto,
        })

      test("avec `employee:update-photo` : la pastille du portrait demande la fenêtre avec l'employé affiché", async () => {
        renderPage("?employee=e1", { ...ALL, canChangePhoto: true })
        const aside = await panel("Dominic Weston")

        fireEvent.click(button(aside)!)
        expect(rowActions.changePhoto).toHaveBeenCalledWith(DOMINIC)
      })

      test("en haut à gauche, avant la croix, comme sur le panneau des décorateurs", async () => {
        renderPage("?employee=e1", { ...ALL, canChangePhoto: true })
        const aside = await panel("Dominic Weston")

        const header = aside.querySelector("header")!
        const buttons = within(header).getAllByRole("button")
        expect(buttons[0]).toBe(button(aside))
        expect(buttons.at(-1)).toHaveAccessibleName(EMPLOYEE.detail.close)
        // Dans le portrait, pas dans le pied d'actions.
        expect(
          within(aside).queryByRole("contentinfo")?.contains(button(aside))
        ).not.toBe(true)
      })

      test("sans la permission : pas de pastille, la croix reste", async () => {
        renderPage("?employee=e1", { ...ALL, canChangePhoto: false })
        const aside = await panel("Dominic Weston")

        expect(button(aside)).not.toBeInTheDocument()
        expect(
          within(aside).getByRole("button", { name: EMPLOYEE.detail.close })
        ).toBeInTheDocument()
      })

      test("elle ne dépend que de `canChangePhoto`, pas des droits de modifier ou de supprimer", async () => {
        renderPage("?employee=e1", {
          ...ALL,
          canUpdate: false,
          canDelete: false,
          canAssignZone: false,
          canChangePhoto: true,
        })
        const aside = await panel("Dominic Weston")

        expect(button(aside)).toBeInTheDocument()
        expect(within(aside).queryByRole("contentinfo")).not.toBeInTheDocument()
      })

      test("sur une fiche sans compte aussi", async () => {
        renderPage("?employee=e2", { ...ALL, canChangePhoto: true })
        const aside = await panel("Selina Hunter")

        fireEvent.click(button(aside)!)
        expect(rowActions.changePhoto).toHaveBeenCalledWith(SELINA)
      })
    })

    test("une action refusée par les droits est omise", async () => {
      renderPage("?employee=e1", { ...ALL, canUpdate: false })
      const aside = await panel("Dominic Weston")
      expect(
        within(aside).queryByRole("button", { name: EMPLOYEE.detail.edit })
      ).not.toBeInTheDocument()
      expect(
        within(aside).getByRole("button", { name: EMPLOYEE.detail.delete })
      ).toBeInTheDocument()
    })

    test("sans droit de modifier ni de supprimer : pas de pied d'actions", async () => {
      renderPage("?employee=e1", {
        ...ALL,
        canUpdate: false,
        canDelete: false,
      })
      const aside = await panel("Dominic Weston")
      expect(within(aside).queryByRole("contentinfo")).not.toBeInTheDocument()
      expect(
        within(aside).queryByRole("button", { name: EMPLOYEE.detail.edit })
      ).not.toBeInTheDocument()
      expect(
        within(aside).queryByRole("button", { name: EMPLOYEE.detail.delete })
      ).not.toBeInTheDocument()
    })
  })

  describe("erreurs de chargement", () => {
    test("fiche introuvable : le dit, sans « Réessayer », et on peut fermer", async () => {
      fetchEmployee.mockRejectedValue(new NotFound("Employé introuvable."))
      renderPage("?employee=disparu")
      const alert = await screen.findByRole("alert")
      expect(
        within(alert).getByText(EMPLOYEE.detail.notFound)
      ).toBeInTheDocument()
      expect(
        within(alert).queryByRole("button", { name: EMPLOYEE.detail.retry })
      ).not.toBeInTheDocument()

      fireEvent.click(
        within(alert).getByRole("button", { name: EMPLOYEE.detail.close })
      )
      await waitFor(() =>
        expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
      )
    })

    test("autre erreur : « Réessayer » relit la fiche", async () => {
      fetchEmployee.mockRejectedValueOnce(new Error("réseau"))
      renderPage("?employee=e1", ALL, [])
      const alert = await screen.findByRole("alert")
      expect(within(alert).getByText(EMPLOYEE.detail.error)).toBeInTheDocument()

      fireEvent.click(
        within(alert).getByRole("button", { name: EMPLOYEE.detail.retry })
      )
      await panel("Dominic Weston")
      expect(fetchEmployee).toHaveBeenCalledTimes(2)
    })
  })
})
