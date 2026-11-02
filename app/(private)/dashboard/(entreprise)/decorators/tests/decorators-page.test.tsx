import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  act,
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
import { DECORATOR } from "@/constants/decorator"
import { LIST } from "@/constants/list"
import { NotFound } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"

import { DecoratorsPageClient } from "../components/decorators-page-client"
import { DECORATOR_PANEL_MEDIA } from "../hooks/use-decorator-panel"
import {
  fetchDecoratorApi,
  fetchDecoratorCollectionApi,
} from "../services/decorators.api"
import type { DecoratorAbilities } from "../types/decorator"

vi.mock("../services/decorators.api", () => ({
  fetchDecoratorApi: vi.fn(),
  fetchDecoratorCollectionApi: vi.fn(),
  removeDecoratorApi: vi.fn(),
  removeDecoratorsApi: vi.fn(),
}))

// Les actions ouvrent des fenêtres (testées à part, `delete-decorators.test.tsx`) : ici on vérifie seulement
// qu'elles reçoivent le décorateur de la ligne ou la sélection.
const selectionActions = vi.hoisted(() => ({ remove: vi.fn() }))
vi.mock("../hooks/use-decorators-selection-actions", () => ({
  useDecoratorsSelectionActions: () => selectionActions,
}))
const rowActions = vi.hoisted(() => ({
  create: vi.fn(),
  edit: vi.fn(),
  changePhoto: vi.fn(),
  remove: vi.fn(),
}))
vi.mock("../hooks/use-decorator-row-actions", () => ({
  useDecoratorRowActions: () => rowActions,
}))

const ALL: DecoratorAbilities = {
  canCreate: true,
  canUpdate: true,
  canUpdatePhoto: true,
  canDelete: true,
}
const NONE: DecoratorAbilities = {
  canCreate: false,
  canUpdate: false,
  canUpdatePhoto: false,
  canDelete: false,
}

// jsdom n'a pas de `matchMedia` : on simule l'écran (`screenState.wide` : vue large, panneau possible).
const screenState = { wide: true, listeners: new Set<() => void>() }
function stubMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      get matches() {
        return query === DECORATOR_PANEL_MEDIA && screenState.wide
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

const fetchCollection = vi.mocked(fetchDecoratorCollectionApi)
const fetchDecorator = vi.mocked(fetchDecoratorApi)

const decorator = (overrides: Partial<Decorator> = {}): Decorator => ({
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Pas de type de décoration, est apte à tout style",
  photoId: null,
  photoUrl: null,
  createdAt: new Date("2026-10-28T10:00:00Z"),
  updatedAt: new Date("2026-10-28T10:00:00Z"),
  ...overrides,
})

const ROSE = decorator()
const ROMY = decorator({
  id: "d2",
  firstName: "Romy",
  lastName: "Lyons",
  phone: "",
  email: "",
  experience: "",
  averageCreationTime: "",
  decorationType: "",
})

const page = (items: Decorator[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 15,
  pageCount: items.length > 0 ? 1 : 0,
})

function renderPage(searchParams = "", abilities: DecoratorAbilities = ALL) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const { unmount } = render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <DecoratorsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "", unmount }
}

beforeEach(() => {
  vi.resetAllMocks()
  screenState.wide = true
  screenState.listeners.clear()
  stubMatchMedia()
})

describe("DecoratorsPageClient", () => {
  test("demande la première page, les plus récents d'abord, et affiche chaque décorateur", async () => {
    fetchCollection.mockResolvedValue(page([ROSE, ROMY]))
    renderPage()

    // Premier chargement : le squelette.
    expect(screen.getAllByTestId("data-table-skeleton-row")).toHaveLength(5)

    const table = await screen.findByRole("table", {
      name: DECORATOR.table.label,
    })
    await within(table).findByText("Rose De Bellombre")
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

    // « Prénom Nom », initiales dans le même ordre, l'email sous le nom, puis les colonnes.
    const rose = within(table).getByText("Rose De Bellombre").closest("tr")!
    expect(within(rose).getByText("RD")).toBeInTheDocument()
    expect(within(rose).getByText("rosedebellombr@mail.fb")).toBeInTheDocument()
    expect(within(rose).getByText("555-2901")).toBeInTheDocument()
    expect(within(rose).getByText("Amateur")).toBeInTheDocument()
  })

  test("une fiche sans email ni téléphone : « Sans email » et des tirets", async () => {
    fetchCollection.mockResolvedValue(page([ROMY]))
    renderPage()

    const row = (await screen.findByText("Romy Lyons")).closest("tr")!
    expect(within(row).getByText(DECORATOR.noEmail)).toBeInTheDocument()
    expect(
      within(row).getAllByText(DECORATOR.noValue).length
    ).toBeGreaterThanOrEqual(3)
  })

  test("« Temps de création » et « Modifié le » sont masquées au premier affichage", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage()

    const table = await screen.findByRole("table", {
      name: DECORATOR.table.label,
    })
    await within(table).findByText("Rose De Bellombre")
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent)
    expect(headers.join(" ")).toContain(DECORATOR.column.createdAt)
    expect(headers.join(" ")).not.toContain(
      DECORATOR.column.averageCreationTime
    )
    expect(headers.join(" ")).not.toContain(DECORATOR.column.updatedAt)
  })

  test("aucun décorateur : l'état vide de la page", async () => {
    fetchCollection.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByText(DECORATOR.empty.title)).toBeInTheDocument()
  })

  test("une recherche sans résultat propose de l'effacer", async () => {
    fetchCollection.mockResolvedValue(page([]))
    renderPage("?search=zzz")

    expect(
      await screen.findByText(DECORATOR.empty.searchTitle)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: DECORATOR.filter.reset })
    ).toBeInTheDocument()
  })
})

describe("panneau de détail", () => {
  test("le nom d'une ligne ouvre la fiche dans l'URL : coordonnées et décoration", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    const { lastUrl } = renderPage()

    fireEvent.click(
      await screen.findByRole("button", {
        name: `${DECORATOR.detail.open} Rose De Bellombre`,
      })
    )

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    expect(lastUrl()).toContain("decorator=d1")
    expect(fetchDecorator).toHaveBeenCalledWith("d1", expect.anything())
    expect(
      within(panel).getByText("rosedebellombr@mail.fb")
    ).toBeInTheDocument()
    expect(
      within(panel).getByText("Quelques heures / Jours")
    ).toBeInTheDocument()
    expect(
      within(panel).getByText(
        "Pas de type de décoration, est apte à tout style"
      )
    ).toBeInTheDocument()
    // Le téléphone et l'email se copient ; pas les champs de décoration.
    expect(
      within(panel).getByRole("button", { name: DECORATOR.detail.copyPhone })
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole("button", { name: DECORATOR.detail.copyEmail })
    ).toBeInTheDocument()
  })

  test("un lien `?decorator=` rouvre la fiche ; la croix la ferme", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    const { lastUrl } = renderPage("?decorator=d1")

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    fireEvent.click(
      within(panel).getByRole("button", { name: DECORATOR.detail.close })
    )
    await waitFor(() => expect(lastUrl()).not.toContain("decorator="))
  })

  test("une fiche introuvable le dit, sans « Réessayer »", async () => {
    fetchCollection.mockResolvedValue(page([]))
    fetchDecorator.mockRejectedValue(new NotFound("Décorateur introuvable."))
    renderPage("?decorator=nope")

    expect(
      await screen.findByText(DECORATOR.detail.notFound)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: DECORATOR.detail.retry })
    ).not.toBeInTheDocument()
  })

  test("en vue mobile, pas de panneau et les noms ne sont pas des boutons", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage("?decorator=d1")
    resize(false)

    await screen.findByText("Rose De Bellombre")
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: `${DECORATOR.detail.open} Rose De Bellombre`,
      })
    ).not.toBeInTheDocument()
  })
})

describe("suppression", () => {
  test("sans `decorator:delete` : ni cases, ni menu « ⋮ », ni pied de panneau", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    renderPage("?decorator=d1", NONE)

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: `${LIST.table.actionsFor} Rose De Bellombre`,
      })
    ).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole("button", { name: DECORATOR.detail.delete })
    ).not.toBeInTheDocument()
  })

  test("avec `decorator:delete` seul, le menu « ⋮ » d'une ligne ne propose que « Supprimer », qui reçoit le décorateur de la ligne", async () => {
    fetchCollection.mockResolvedValue(page([ROSE, ROMY]))
    renderPage("", { ...NONE, canDelete: true })

    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} Rose De Bellombre`,
      })
    )
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      DECORATOR.rowAction.delete,
    ])
    fireEvent.click(items[0])
    expect(rowActions.remove).toHaveBeenCalledWith(ROSE)
  })

  test("cocher des lignes ouvre la barre : « Supprimer » reçoit les décorateurs cochés", async () => {
    fetchCollection.mockResolvedValue(page([ROSE, ROMY]))
    renderPage()

    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: `${LIST.table.selectRow} Rose De Bellombre`,
      })
    )
    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.deleteMany })
    )
    expect(selectionActions.remove).toHaveBeenCalledWith([ROSE])
  })

  test("le pied du panneau supprime le décorateur affiché, puis ferme le panneau", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    renderPage("?decorator=d1")

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    fireEvent.click(
      within(panel).getByRole("button", { name: DECORATOR.detail.delete })
    )
    expect(rowActions.remove).toHaveBeenCalledWith(ROSE, expect.any(Function))
  })
})

describe("ajout, modification et photo", () => {
  const openMenu = async (name = "Rose De Bellombre") => {
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.actionsFor} ${name}`,
      })
    )
    return screen.findAllByRole("menuitem")
  }

  test("« Ajouter un décorateur » (le bouton or) ouvre la fenêtre d'ajout ; absent sans `decorator:create`", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    const { unmount } = renderPage()

    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.create })
    )
    expect(rowActions.create).toHaveBeenCalledTimes(1)
    unmount()

    renderPage("", { ...ALL, canCreate: false })
    await screen.findByText("Rose De Bellombre")
    expect(
      screen.queryByRole("button", { name: DECORATOR.button.create })
    ).not.toBeInTheDocument()
  })

  test("le menu « ⋮ » : « Changer la photo », « Modifier », puis « Supprimer » en dernier", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage()

    const items = await openMenu()
    expect(items.map((item) => item.textContent)).toEqual([
      DECORATOR.rowAction.changePhoto,
      DECORATOR.rowAction.edit,
      DECORATOR.rowAction.delete,
    ])
  })

  test("la suppression est toujours la dernière action, quels que soient les droits", async () => {
    const combinations: DecoratorAbilities[] = [
      ALL,
      { ...NONE, canDelete: true, canUpdate: true },
      { ...NONE, canDelete: true, canUpdatePhoto: true },
      { ...NONE, canDelete: true },
    ]
    for (const abilities of combinations) {
      fetchCollection.mockResolvedValue(page([ROSE]))
      renderPage("", abilities)
      const names = (await openMenu()).map((item) => item.textContent)
      expect(names.at(-1)).toBe(DECORATOR.rowAction.delete)
      expect(
        names.filter((name) => name === DECORATOR.rowAction.delete)
      ).toHaveLength(1)
      cleanup()
    }
  })

  test("une action refusée est omise : sans `decorator:update-photo`, pas de « Changer la photo »", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage("", { ...ALL, canUpdatePhoto: false })

    const names = (await openMenu()).map((item) => item.textContent)
    expect(names).toEqual([
      DECORATOR.rowAction.edit,
      DECORATOR.rowAction.delete,
    ])
  })

  test("sans aucun droit d'action, la colonne « ⋮ » n'existe pas", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage("", { ...NONE, canCreate: true })

    await screen.findByText("Rose De Bellombre")
    expect(
      screen.queryByRole("button", {
        name: `${LIST.table.actionsFor} Rose De Bellombre`,
      })
    ).not.toBeInTheDocument()
  })

  test("chaque action de ligne reçoit le décorateur de la ligne", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    renderPage()

    for (const [label, action] of [
      [DECORATOR.rowAction.changePhoto, rowActions.changePhoto],
      [DECORATOR.rowAction.edit, rowActions.edit],
    ] as const) {
      await openMenu()
      fireEvent.click(screen.getByRole("menuitem", { name: label }))
      expect(action).toHaveBeenCalledWith(ROSE)
      await waitFor(() =>
        expect(screen.queryByRole("menuitem")).not.toBeInTheDocument()
      )
    }
  })

  test("le panneau : la pastille « Changer la photo » et « Modifier la fiche » ouvrent leurs fenêtres", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    renderPage("?decorator=d1")

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    fireEvent.click(
      within(panel).getByRole("button", { name: DECORATOR.detail.changePhoto })
    )
    expect(rowActions.changePhoto).toHaveBeenCalledWith(ROSE)

    fireEvent.click(
      within(panel).getByRole("button", { name: DECORATOR.detail.edit })
    )
    expect(rowActions.edit).toHaveBeenCalledWith(ROSE)

    // « Modifier la fiche » au-dessus de « Supprimer le décorateur » : la suppression est en dernier.
    const labels = within(panel)
      .getAllByRole("button")
      .map((button) => button.textContent)
    expect(labels.indexOf(DECORATOR.detail.edit)).toBeLessThan(
      labels.indexOf(DECORATOR.detail.delete)
    )
  })

  test("le panneau sans `update` ni `update-photo` : ni pastille, ni « Modifier la fiche »", async () => {
    fetchCollection.mockResolvedValue(page([ROSE]))
    fetchDecorator.mockResolvedValue(ROSE)
    renderPage("?decorator=d1", { ...NONE, canDelete: true })

    const panel = await screen.findByRole("complementary", {
      name: `${DECORATOR.detail.panelLabel} Rose De Bellombre`,
    })
    expect(
      within(panel).queryByRole("button", {
        name: DECORATOR.detail.changePhoto,
      })
    ).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole("button", { name: DECORATOR.detail.edit })
    ).not.toBeInTheDocument()
    expect(
      within(panel).getByRole("button", { name: DECORATOR.detail.delete })
    ).toBeInTheDocument()
  })
})
