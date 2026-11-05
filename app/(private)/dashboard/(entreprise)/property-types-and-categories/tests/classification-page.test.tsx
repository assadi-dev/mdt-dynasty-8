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
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import {
  fetchPropertyCategoryCollectionApi,
  fetchPropertyTypeCollectionApi,
} from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import { PROPERTY_CLASSIFICATION } from "@/constants/property-classification"
import { PROPERTY_TYPE } from "@/constants/property-type"
import { Conflict, Forbidden } from "@/core/http/http-errors"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import type { PropertyType } from "@/features/property-types/dto/schema"
import { toast } from "@/lib/toaster"

import { ClassificationPageClient } from "../components/classification-page-client"
import {
  createPropertyCategoryApi,
  removePropertyCategoriesApi,
  removePropertyCategoryApi,
  setPropertyCategoriesVisibilityApi,
  updatePropertyCategoryApi,
} from "../services/property-categories.api"
import {
  createPropertyTypeApi,
  removePropertyTypeApi,
  removePropertyTypesApi,
  setPropertyTypesVisibilityApi,
  updatePropertyTypeApi,
} from "../services/property-types.api"
import type {
  ClassificationAbilities,
  ResourceAbilities,
} from "../types/classification"

// La lecture est celle de la page Biens (même route, mêmes clés) ; les écritures sont celles de la page.
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api",
  () => ({
    fetchPropertyTypeCollectionApi: vi.fn(),
    fetchPropertyCategoryCollectionApi: vi.fn(),
  })
)
vi.mock("../services/property-types.api", () => ({
  createPropertyTypeApi: vi.fn(),
  updatePropertyTypeApi: vi.fn(),
  removePropertyTypeApi: vi.fn(),
  removePropertyTypesApi: vi.fn(),
  setPropertyTypesVisibilityApi: vi.fn(),
}))
vi.mock("../services/property-categories.api", () => ({
  createPropertyCategoryApi: vi.fn(),
  updatePropertyCategoryApi: vi.fn(),
  removePropertyCategoryApi: vi.fn(),
  removePropertyCategoriesApi: vi.fn(),
  setPropertyCategoriesVisibilityApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ALL_RIGHTS: ResourceAbilities = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}
const NO_RIGHTS: ResourceAbilities = {
  canRead: false,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
}
const ALL: ClassificationAbilities = { type: ALL_RIGHTS, category: ALL_RIGHTS }

const fetchTypes = vi.mocked(fetchPropertyTypeCollectionApi)
const fetchCategories = vi.mocked(fetchPropertyCategoryCollectionApi)
const createType = vi.mocked(createPropertyTypeApi)
const updateType = vi.mocked(updatePropertyTypeApi)
const removeType = vi.mocked(removePropertyTypeApi)
const removeTypes = vi.mocked(removePropertyTypesApi)
const setTypesVisibility = vi.mocked(setPropertyTypesVisibilityApi)
const createCategory = vi.mocked(createPropertyCategoryApi)
const updateCategory = vi.mocked(updatePropertyCategoryApi)
const removeCategory = vi.mocked(removePropertyCategoryApi)
const setCategoriesVisibility = vi.mocked(setPropertyCategoriesVisibilityApi)
const removeCategories = vi.mocked(removePropertyCategoriesApi)

const propertyType = (overrides: Partial<PropertyType>): PropertyType => ({
  id: "t1",
  name: "Appartement",
  isVisible: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const propertyCategory = (
  overrides: Partial<PropertyCategory>
): PropertyCategory => ({
  id: "c1",
  name: "Coup de cœur",
  isVisible: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const TYPES = [
  propertyType({}),
  propertyType({ id: "t2", name: "Garage", isVisible: false }),
]
const CATEGORIES = [
  propertyCategory({}),
  propertyCategory({ id: "c2", name: "Luxe", isVisible: false }),
]

const page = <T,>(items: T[], total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 15,
  pageCount: 1,
})

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage(
  searchParams = "",
  abilities: ClassificationAbilities = ALL
) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <ClassificationPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "", invalidate }
}

beforeEach(() => {
  vi.resetAllMocks()
  // La liste et le nombre des onglets passent par la même route : le nombre est une page d'une ligne.
  fetchTypes.mockImplementation(async (query) =>
    page(query?.pageSize === 1 ? TYPES.slice(0, 1) : TYPES, TYPES.length)
  )
  fetchCategories.mockImplementation(async (query) =>
    page(
      query?.pageSize === 1 ? CATEGORIES.slice(0, 1) : CATEGORIES,
      CATEGORIES.length
    )
  )
})

afterEach(cleanup)

// Coche toute la page affichée. Les lignes arrivent après le squelette : on attend la première, sinon la case
// de l'en-tête coche zéro ligne.
async function selectPage(firstRowName: string) {
  await screen.findByText(firstRowName)
  fireEvent.click(
    await screen.findByRole("checkbox", { name: LIST.table.selectPage })
  )
}

const typesTable = () =>
  screen.findByRole("table", { name: PROPERTY_TYPE.table.label })
const categoriesTable = () =>
  screen.findByRole("table", { name: PROPERTY_CATEGORY.table.label })

describe("onglets", () => {
  test("les types s'affichent par défaut, dans l'ordre d'affichage, avec le nombre de chaque onglet", async () => {
    renderPage()
    const table = await typesTable()
    await within(table).findByText("Appartement")
    expect(within(table).getByText("Garage")).toBeInTheDocument()

    const tabs = screen.getByRole("tablist", {
      name: PROPERTY_CLASSIFICATION.tabs.label,
    })
    const typesTab = within(tabs).getByRole("tab", {
      name: new RegExp(PROPERTY_CLASSIFICATION.tabs.types),
    })
    expect(typesTab).toHaveAttribute("aria-selected", "true")
    await waitFor(() => expect(typesTab).toHaveTextContent("2"))
    expect(
      within(tabs).getByRole("tab", {
        name: new RegExp(PROPERTY_CLASSIFICATION.tabs.categories),
      })
    ).toHaveTextContent("2")
    // La liste demande la première page, de A à Z.
    expect(fetchTypes).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 15,
        search: "",
        orderBy: "name",
        orderDirection: "asc",
      },
      expect.anything()
    )
  })

  test("« Catégories » écrit l'onglet dans l'URL et charge les catégories de A à Z", async () => {
    const { lastUrl } = renderPage()
    await typesTable()
    fireEvent.click(
      screen.getByRole("tab", {
        name: new RegExp(PROPERTY_CLASSIFICATION.tabs.categories),
      })
    )

    const table = await categoriesTable()
    await within(table).findByText("Coup de cœur")
    expect(lastUrl()).toBe("?view=categories")
    expect(fetchCategories).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        pageSize: 15,
        orderBy: "name",
        orderDirection: "asc",
      }),
      expect.anything()
    )
  })

  test("changer d'onglet efface la recherche, le tri, le filtre et la page de l'onglet quitté", async () => {
    const { lastUrl } = renderPage(
      "?search=ga&orderBy=name&page=2&isVisible=false"
    )
    await typesTable()
    fireEvent.click(
      screen.getByRole("tab", {
        name: new RegExp(PROPERTY_CLASSIFICATION.tabs.categories),
      })
    )
    await waitFor(() => expect(lastUrl()).toBe("?view=categories"))
  })

  test("un lien ?view=categories rouvre l'onglet des catégories", async () => {
    renderPage("?view=categories")
    expect(await categoriesTable()).toBeInTheDocument()
    expect(fetchCategories).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 15 }),
      expect.anything()
    )
  })

  test("sans le droit de lire les types, seul l'onglet des catégories est proposé", async () => {
    renderPage("", { type: NO_RIGHTS, category: ALL_RIGHTS })
    expect(await categoriesTable()).toBeInTheDocument()
    expect(
      screen.queryByRole("tab", {
        name: new RegExp(PROPERTY_CLASSIFICATION.tabs.types),
      })
    ).not.toBeInTheDocument()
    // Aucune requête sur les types : l'utilisateur n'y a pas droit.
    expect(fetchTypes).not.toHaveBeenCalled()
  })

  test("un lien vers un onglet interdit retombe sur celui qui est permis", async () => {
    renderPage("?view=categories", { type: ALL_RIGHTS, category: NO_RIGHTS })
    expect(await typesTable()).toBeInTheDocument()
    expect(fetchCategories).not.toHaveBeenCalled()
  })

  test("sans aucun droit de lecture : la page l'explique, sans requête", () => {
    renderPage("", { type: NO_RIGHTS, category: NO_RIGHTS })
    expect(
      screen.getByText(PROPERTY_CLASSIFICATION.noAccess.title)
    ).toBeInTheDocument()
    expect(
      screen.getByText(PROPERTY_CLASSIFICATION.noAccess.description)
    ).toBeInTheDocument()
    expect(fetchTypes).not.toHaveBeenCalled()
    expect(fetchCategories).not.toHaveBeenCalled()
  })
})

describe("onglet Types", () => {
  test("chaque ligne dit sa visibilité par un interrupteur seul, sans texte à côté", async () => {
    renderPage()
    const table = await typesTable()
    const visible = (await within(table).findByText("Appartement")).closest(
      "tr"
    )!
    expect(
      within(visible).getByRole("switch", {
        name: `${PROPERTY_TYPE.toggle.label} : Appartement`,
      })
    ).toBeChecked()

    const hidden = within(table).getByText("Garage").closest("tr")!
    expect(
      within(hidden).getByRole("switch", {
        name: `${PROPERTY_TYPE.toggle.label} : Garage`,
      })
    ).not.toBeChecked()

    // Ni « Visible » ni « Masqué » écrits dans la colonne.
    expect(within(table).queryByText("Visible")).not.toBeInTheDocument()
    expect(within(table).queryByText("Masqué")).not.toBeInTheDocument()
  })

  test("les colonnes sont Type, Visibilité et Créé le : ni « Ordre » ni « Modifié le »", async () => {
    renderPage()
    const table = await typesTable()
    await within(table).findByText("Appartement")
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent)
    expect(headers).toEqual(
      expect.arrayContaining([
        PROPERTY_TYPE.column.name,
        PROPERTY_TYPE.column.isVisible,
        PROPERTY_TYPE.column.createdAt,
      ])
    )
    expect(headers.join("|")).not.toMatch(/Ordre|Modifié/)
    // « Créé le » montre la date de création de la ligne (1ᵉʳ octobre 2026).
    const row = within(table).getByText("Appartement").closest("tr")!
    expect(within(row).getByText(/oct\.? 2026/)).toBeInTheDocument()
    expect(within(row).getByText(/1 oct/)).toBeInTheDocument()
  })

  test("l'intitulé « Visibilité » et l'interrupteur sont centrés dans la colonne", async () => {
    renderPage()
    const table = await typesTable()
    const header = within(table).getByRole("columnheader", {
      name: PROPERTY_TYPE.column.isVisible,
    })
    expect(header).toHaveClass("text-center")
    const cell = (
      await within(table).findByRole("switch", {
        name: `${PROPERTY_TYPE.toggle.label} : Appartement`,
      })
    ).closest("td")!
    expect(cell).toHaveClass("text-center")
    expect(cell.firstElementChild).toHaveClass("flex", "justify-center")
  })

  test("l'interrupteur envoie ce seul champ, recharge les listes de choix et le dit dans un toast", async () => {
    updateType.mockResolvedValue(propertyType({ id: "t1", isVisible: false }))
    const { invalidate } = renderPage()
    const table = await typesTable()
    fireEvent.click(
      await within(table).findByRole("switch", {
        name: `${PROPERTY_TYPE.toggle.label} : Appartement`,
      })
    )

    await waitFor(() =>
      expect(updateType).toHaveBeenCalledWith("t1", { isVisible: false })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.success.hide,
      })
    )
    // Même préfixe que les listes de choix du formulaire d'un bien.
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["property-types", "collection"],
    })
  })

  test("sans le droit de modifier, l'interrupteur est grisé", async () => {
    renderPage("", {
      type: { ...ALL_RIGHTS, canUpdate: false },
      category: ALL_RIGHTS,
    })
    const table = await typesTable()
    expect(
      await within(table).findByRole("switch", {
        name: `${PROPERTY_TYPE.toggle.label} : Appartement`,
      })
    ).toHaveAttribute("aria-disabled", "true")
  })

  test("le filtre « Visibilité » propose Tous, Visibles, Masqués ; il part en `isVisible`, ramène en page 1 et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage("?page=2")
    await typesTable()
    const filter = screen.getByRole("combobox", {
      name: PROPERTY_TYPE.filter.visibility.label,
    })
    expect(filter).toHaveTextContent(PROPERTY_TYPE.filter.visibility.all)

    press(filter)
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      PROPERTY_TYPE.filter.visibility.all,
      PROPERTY_TYPE.filter.visibility.visible,
      PROPERTY_TYPE.filter.visibility.hidden,
    ])
    press(
      screen.getByRole("option", {
        name: PROPERTY_TYPE.filter.visibility.hidden,
      })
    )

    await waitFor(() => expect(lastUrl()).toBe("?isVisible=false"))
    await waitFor(() =>
      expect(fetchTypes).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, isVisible: false }),
        expect.anything()
      )
    )
  })

  test("la recherche part vers l'API et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    await typesTable()
    fireEvent.change(
      screen.getByRole("searchbox", { name: PROPERTY_TYPE.search.label }),
      { target: { value: "gar" } }
    )
    await waitFor(() => expect(lastUrl()).toBe("?search=gar"))
    await waitFor(() =>
      expect(fetchTypes).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "gar" }),
        expect.anything()
      )
    )
  })

  test("« Ajouter un type » n'existe qu'avec le droit de création", async () => {
    renderPage()
    expect(
      await screen.findByRole("button", { name: PROPERTY_TYPE.button.create })
    ).toBeInTheDocument()
    cleanup()

    renderPage("", {
      type: { ...ALL_RIGHTS, canCreate: false },
      category: ALL_RIGHTS,
    })
    await typesTable()
    expect(
      screen.queryByRole("button", { name: PROPERTY_TYPE.button.create })
    ).not.toBeInTheDocument()
  })

  test("le formulaire d'ajout n'a que le nom et la visibilité (visible au départ), et envoie le nom", async () => {
    createType.mockResolvedValue(propertyType({ id: "t9", name: "Bureau" }))
    renderPage()
    fireEvent.click(
      await screen.findByRole("button", { name: PROPERTY_TYPE.button.create })
    )
    const dialog = await screen.findByRole("dialog")
    // Pas de champ d'ordre d'affichage : il est géré ailleurs.
    expect(within(dialog).queryByLabelText(/Ordre/)).not.toBeInTheDocument()
    expect(
      within(dialog).getByRole("switch", {
        name: PROPERTY_TYPE.form.isVisible,
      })
    ).toBeChecked()

    fireEvent.change(within(dialog).getByRole("textbox", { name: /Nom/ }), {
      target: { value: "Bureau" },
    })
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.submitCreate,
      })
    )

    await waitFor(() =>
      expect(createType).toHaveBeenCalledWith({
        name: "Bureau",
        isVisible: true,
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.success.create,
      })
    )
  })

  test("un nom vide reste sous le champ : rien n'est envoyé", async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole("button", { name: PROPERTY_TYPE.button.create })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.submitCreate,
      })
    )
    expect(
      await within(dialog).findByText("Saisissez le nom du type.")
    ).toBeInTheDocument()
    expect(createType).not.toHaveBeenCalled()
  })

  test("la modification reprend le type et envoie ses champs", async () => {
    updateType.mockResolvedValue(propertyType({ name: "Appartements" }))
    renderPage()
    const table = await typesTable()
    const row = (await within(table).findByText("Appartement")).closest("tr")!
    fireEvent.click(
      within(row).getByRole("button", {
        name: new RegExp(`${LIST.table.actionsFor} Appartement`),
      })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: PROPERTY_TYPE.rowAction.edit,
      })
    )

    const dialog = await screen.findByRole("dialog")
    const name = within(dialog).getByRole("textbox", { name: /Nom/ })
    expect(name).toHaveValue("Appartement")
    expect(within(dialog).queryByLabelText(/Ordre/)).not.toBeInTheDocument()
    // Sans changement, rien à enregistrer.
    expect(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.submitUpdate,
      })
    ).toBeDisabled()

    fireEvent.change(name, { target: { value: "Appartements" } })
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.submitUpdate,
      })
    )
    await waitFor(() =>
      expect(updateType).toHaveBeenCalledWith("t1", {
        name: "Appartements",
        isVisible: true,
      })
    )
  })

  test("cocher la page ouvre la barre d'actions groupées ; confirmer supprime par la route de la collection et vide la sélection", async () => {
    removeTypes.mockResolvedValue({ success: ["t1", "t2"], fail: [] })
    renderPage()
    await selectPage("Appartement")
    expect(await screen.findByText(/2\s+sélectionnés$/)).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: PROPERTY_TYPE.button.deleteMany })
    )
    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent("Supprimer 2 types de biens ?")
    expect(confirmation).toHaveTextContent("Appartement")
    expect(confirmation).toHaveTextContent("Garage")
    expect(removeTypes).not.toHaveBeenCalled()

    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: PROPERTY_TYPE.button.delete,
      })
    )
    await waitFor(() => expect(removeTypes).toHaveBeenCalledWith(["t1", "t2"]))
    expect(removeType).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.success.deleteMany,
      })
    )
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
  })

  test("l'action groupée « Visible » ouvre une fenêtre à interrupteur Oui / Non, appliquée à tous les types cochés", async () => {
    setTypesVisibility.mockResolvedValue({ success: ["t1", "t2"], fail: [] })
    const { invalidate } = renderPage()
    await selectPage("Appartement")
    // Dans la barre, « Visible » vient avant « Supprimer », qui reste la dernière.
    const bar = await screen.findByRole("toolbar")
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent)
    ).toEqual(
      expect.arrayContaining([
        PROPERTY_TYPE.button.visibility,
        PROPERTY_TYPE.button.deleteMany,
      ])
    )
    fireEvent.click(
      within(bar).getByRole("button", { name: PROPERTY_TYPE.button.visibility })
    )

    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveTextContent(PROPERTY_TYPE.visibilityDialog.title)
    expect(dialog).toHaveTextContent("Appartement")
    expect(dialog).toHaveTextContent("Garage")
    // « Oui » au départ, dit par un mot et par l'interrupteur.
    const toggle = within(dialog).getByRole("switch", {
      name: PROPERTY_TYPE.visibilityDialog.switchLabel,
    })
    expect(toggle).toBeChecked()
    expect(dialog).toHaveTextContent(PROPERTY_TYPE.visibilityDialog.yes)
    expect(setTypesVisibility).not.toHaveBeenCalled()

    fireEvent.click(toggle)
    expect(toggle).not.toBeChecked()
    expect(dialog).toHaveTextContent(PROPERTY_TYPE.visibilityDialog.no)
    expect(dialog).toHaveTextContent(PROPERTY_TYPE.visibilityDialog.hintNoMany)

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.applyVisibility,
      })
    )
    await waitFor(() =>
      expect(setTypesVisibility).toHaveBeenCalledWith(["t1", "t2"], false)
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.success.hideMany,
      })
    )
    // Les listes de choix des formulaires de bien se rechargent avec la liste.
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["property-types", "collection"],
    })
    // La sélection se vide, la fenêtre se ferme.
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
  })

  test("« Visible » sans toucher l'interrupteur rend les types visibles ; un échec partiel avertit", async () => {
    setTypesVisibility.mockResolvedValue({
      success: ["t1"],
      fail: [{ id: "t2", reason: "Type de bien introuvable." }],
    })
    renderPage()
    await selectPage("Appartement")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_TYPE.button.visibility,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.applyVisibility,
      })
    )

    await waitFor(() =>
      expect(setTypesVisibility).toHaveBeenCalledWith(["t1", "t2"], true)
    )
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.partial.visibilityMany,
        description: "Type de bien introuvable.",
      })
    )
  })

  test("un refus de l'API laisse la fenêtre ouverte, avec son choix", async () => {
    setTypesVisibility.mockRejectedValue(new Forbidden("Interdit."))
    renderPage()
    await selectPage("Appartement")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_TYPE.button.visibility,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(within(dialog).getByRole("switch"))
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_TYPE.button.applyVisibility,
      })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: PROPERTY_TYPE.error.visibilityMany,
        description: "Interdit.",
      })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(
      within(screen.getByRole("dialog")).getByRole("switch")
    ).not.toBeChecked()
  })

  test("sans le droit de modifier : la barre n'a plus « Visible », seulement « Supprimer »", async () => {
    renderPage("", {
      type: { ...ALL_RIGHTS, canUpdate: false },
      category: ALL_RIGHTS,
    })
    await selectPage("Appartement")
    expect(
      await screen.findByRole("button", {
        name: PROPERTY_TYPE.button.deleteMany,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: PROPERTY_TYPE.button.visibility })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de supprimer : les cases restent pour « Visible », sans « Supprimer »", async () => {
    renderPage("", {
      type: { ...ALL_RIGHTS, canDelete: false },
      category: ALL_RIGHTS,
    })
    await selectPage("Appartement")
    expect(
      await screen.findByRole("button", {
        name: PROPERTY_TYPE.button.visibility,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: PROPERTY_TYPE.button.deleteMany })
    ).not.toBeInTheDocument()
  })

  test("« Supprimer » d'une ligne passe par la route de l'élément, en dernier du menu", async () => {
    removeType.mockResolvedValue(undefined)
    renderPage()
    const table = await typesTable()
    const row = (await within(table).findByText("Garage")).closest("tr")!
    fireEvent.click(
      within(row).getByRole("button", {
        name: new RegExp(`${LIST.table.actionsFor} Garage`),
      })
    )
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      PROPERTY_TYPE.rowAction.edit,
      PROPERTY_TYPE.rowAction.delete,
    ])
    fireEvent.click(items[1])

    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent(PROPERTY_TYPE.dialog.deleteTitle)
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: PROPERTY_TYPE.button.delete,
      })
    )
    await waitFor(() => expect(removeType).toHaveBeenCalledWith("t2"))
    expect(removeTypes).not.toHaveBeenCalled()
  })

  test("sans le droit de suppression ni de modification : ni cases ni menu d'actions", async () => {
    renderPage("", {
      type: { ...ALL_RIGHTS, canDelete: false, canUpdate: false },
      category: ALL_RIGHTS,
    })
    const table = await typesTable()
    await within(table).findByText("Appartement")
    expect(
      within(table).queryByRole("checkbox", { name: LIST.table.selectPage })
    ).not.toBeInTheDocument()
    expect(
      within(table).queryByRole("button", {
        name: new RegExp(LIST.table.actionsFor),
      })
    ).not.toBeInTheDocument()
  })

  test("aucun type : l'état vide l'explique", async () => {
    fetchTypes.mockResolvedValue(page([]))
    renderPage()
    expect(
      await screen.findByText(PROPERTY_TYPE.empty.title)
    ).toBeInTheDocument()
  })

  test("une recherche sans résultat : « Effacer les filtres » vide l'URL", async () => {
    fetchTypes.mockResolvedValue(page([]))
    const { lastUrl } = renderPage("?search=zzz&isVisible=true")
    fireEvent.click(
      await screen.findByRole("button", { name: PROPERTY_TYPE.filter.reset })
    )
    await waitFor(() => expect(lastUrl()).toBe(""))
  })

  test("un chargement en échec propose de réessayer", async () => {
    fetchTypes.mockRejectedValue(new Error("boom"))
    renderPage()
    expect(await screen.findByRole("alert")).toHaveTextContent(LIST.error.title)
    expect(
      screen.getByRole("button", { name: LIST.error.retry })
    ).toBeInTheDocument()
  })
})

describe("onglet Catégories", () => {
  test("chaque ligne porte le nom de la catégorie, sa visibilité et sa date de création", async () => {
    renderPage("?view=categories")
    const table = await categoriesTable()
    await within(table).findByText("Coup de cœur")
    expect(within(table).getByText("Luxe")).toBeInTheDocument()
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent)
    ).toEqual(
      expect.arrayContaining([
        PROPERTY_CATEGORY.column.name,
        PROPERTY_CATEGORY.column.isVisible,
        PROPERTY_CATEGORY.column.createdAt,
      ])
    )
    // Ni « Ordre » ni « Modifiée le ».
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent)
        .join("|")
    ).not.toMatch(/Ordre|Modifié/)
  })

  test("la visibilité est un interrupteur seul, centré, sans texte à côté", async () => {
    renderPage("?view=categories")
    const table = await categoriesTable()
    const visible = (await within(table).findByText("Coup de cœur")).closest(
      "tr"
    )!
    expect(
      within(visible).getByRole("switch", {
        name: `${PROPERTY_CATEGORY.toggle.label} : Coup de cœur`,
      })
    ).toBeChecked()
    const hidden = within(table).getByText("Luxe").closest("tr")!
    expect(
      within(hidden).getByRole("switch", {
        name: `${PROPERTY_CATEGORY.toggle.label} : Luxe`,
      })
    ).not.toBeChecked()

    const header = within(table).getByRole("columnheader", {
      name: PROPERTY_CATEGORY.column.isVisible,
    })
    expect(header).toHaveClass("text-center")
    const cell = within(visible)
      .getByRole("switch", {
        name: `${PROPERTY_CATEGORY.toggle.label} : Coup de cœur`,
      })
      .closest("td")!
    expect(cell).toHaveClass("text-center")
    expect(cell.firstElementChild).toHaveClass("flex", "justify-center")
    expect(within(table).queryByText("Visible")).not.toBeInTheDocument()
    expect(within(table).queryByText("Masquée")).not.toBeInTheDocument()
  })

  test("l'interrupteur envoie ce seul champ, recharge les listes de choix et le dit dans un toast", async () => {
    updateCategory.mockResolvedValue(
      propertyCategory({ id: "c2", name: "Luxe", isVisible: true })
    )
    const { invalidate } = renderPage("?view=categories")
    const table = await categoriesTable()
    fireEvent.click(
      await within(table).findByRole("switch", {
        name: `${PROPERTY_CATEGORY.toggle.label} : Luxe`,
      })
    )

    await waitFor(() =>
      expect(updateCategory).toHaveBeenCalledWith("c2", { isVisible: true })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.success.show,
      })
    )
    // Même préfixe que les listes de choix du formulaire d'un bien.
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["property-categories", "collection"],
    })
  })

  test("sans le droit de modifier, l'interrupteur est grisé", async () => {
    renderPage("?view=categories", {
      type: ALL_RIGHTS,
      category: { ...ALL_RIGHTS, canUpdate: false },
    })
    const table = await categoriesTable()
    expect(
      await within(table).findByRole("switch", {
        name: `${PROPERTY_CATEGORY.toggle.label} : Luxe`,
      })
    ).toHaveAttribute("aria-disabled", "true")
  })

  test("l'action groupée « Visible » ouvre une fenêtre à interrupteur Oui / Non, appliquée à toutes les catégories cochées", async () => {
    setCategoriesVisibility.mockResolvedValue({
      success: ["c1", "c2"],
      fail: [],
    })
    const { invalidate } = renderPage("?view=categories")
    await selectPage("Coup de cœur")
    // Dans la barre, « Visible » vient avant « Supprimer », qui reste la dernière.
    const bar = await screen.findByRole("toolbar")
    expect(
      within(bar)
        .getAllByRole("button")
        .map((button) => button.textContent)
    ).toEqual(
      expect.arrayContaining([
        PROPERTY_CATEGORY.button.visibility,
        PROPERTY_CATEGORY.button.deleteMany,
      ])
    )
    fireEvent.click(
      within(bar).getByRole("button", {
        name: PROPERTY_CATEGORY.button.visibility,
      })
    )

    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveTextContent(PROPERTY_CATEGORY.visibilityDialog.title)
    expect(dialog).toHaveTextContent("Coup de cœur")
    expect(dialog).toHaveTextContent("Luxe")
    // « Oui » au départ, dit par un mot et par l'interrupteur.
    const toggle = within(dialog).getByRole("switch", {
      name: PROPERTY_CATEGORY.visibilityDialog.switchLabel,
    })
    expect(toggle).toBeChecked()
    expect(dialog).toHaveTextContent(PROPERTY_CATEGORY.visibilityDialog.yes)
    expect(setCategoriesVisibility).not.toHaveBeenCalled()

    fireEvent.click(toggle)
    expect(toggle).not.toBeChecked()
    expect(dialog).toHaveTextContent(PROPERTY_CATEGORY.visibilityDialog.no)
    expect(dialog).toHaveTextContent(
      PROPERTY_CATEGORY.visibilityDialog.hintNoMany
    )

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_CATEGORY.button.applyVisibility,
      })
    )
    await waitFor(() =>
      expect(setCategoriesVisibility).toHaveBeenCalledWith(["c1", "c2"], false)
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.success.hideMany,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["property-categories", "collection"],
    })
    // La sélection se vide, la fenêtre se ferme.
    await waitFor(() =>
      expect(screen.queryByText(/sélectionnés?$/)).not.toBeInTheDocument()
    )
  })

  test("« Visible » sans toucher l'interrupteur rend les catégories visibles ; un échec partiel avertit", async () => {
    setCategoriesVisibility.mockResolvedValue({
      success: ["c1"],
      fail: [{ id: "c2", reason: "Catégorie de bien introuvable." }],
    })
    renderPage("?view=categories")
    await selectPage("Coup de cœur")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.visibility,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_CATEGORY.button.applyVisibility,
      })
    )

    await waitFor(() =>
      expect(setCategoriesVisibility).toHaveBeenCalledWith(["c1", "c2"], true)
    )
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.partial.visibilityMany,
        description: "Catégorie de bien introuvable.",
      })
    )
  })

  test("un refus de l'API laisse la fenêtre ouverte, avec son choix", async () => {
    setCategoriesVisibility.mockRejectedValue(new Forbidden("Interdit."))
    renderPage("?view=categories")
    await selectPage("Coup de cœur")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.visibility,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(within(dialog).getByRole("switch"))
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_CATEGORY.button.applyVisibility,
      })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.error.visibilityMany,
        description: "Interdit.",
      })
    )
    expect(
      within(screen.getByRole("dialog")).getByRole("switch")
    ).not.toBeChecked()
  })

  test("sans le droit de modifier : la barre n'a plus « Visible », seulement « Supprimer »", async () => {
    renderPage("?view=categories", {
      type: ALL_RIGHTS,
      category: { ...ALL_RIGHTS, canUpdate: false },
    })
    await selectPage("Coup de cœur")
    expect(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.deleteMany,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: PROPERTY_CATEGORY.button.visibility,
      })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de supprimer : les cases restent pour « Visible », sans « Supprimer »", async () => {
    renderPage("?view=categories", {
      type: ALL_RIGHTS,
      category: { ...ALL_RIGHTS, canDelete: false },
    })
    await selectPage("Coup de cœur")
    expect(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.visibility,
      })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", {
        name: PROPERTY_CATEGORY.button.deleteMany,
      })
    ).not.toBeInTheDocument()
  })

  test("le formulaire d'ajout envoie le nom ; un nom déjà pris laisse la fenêtre ouverte", async () => {
    createCategory.mockRejectedValue(
      new Conflict("Une catégorie de bien porte déjà ce nom.")
    )
    renderPage("?view=categories")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.create,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Nom/ }), {
      target: { value: "Luxe" },
    })
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_CATEGORY.button.submitCreate,
      })
    )

    await waitFor(() =>
      expect(createCategory).toHaveBeenCalledWith({
        name: "Luxe",
        isVisible: true,
      })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.error.create,
        description: "Une catégorie de bien porte déjà ce nom.",
      })
    )
    // La saisie reste : la fenêtre ne se ferme que sur une réussite.
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  test("la modification envoie le nouveau nom et garde la visibilité : une catégorie masquée le reste", async () => {
    updateCategory.mockResolvedValue(propertyCategory({ name: "Prestige" }))
    renderPage("?view=categories")
    const table = await categoriesTable()
    const row = (await within(table).findByText("Luxe")).closest("tr")!
    fireEvent.click(
      within(row).getByRole("button", {
        name: new RegExp(`${LIST.table.actionsFor} Luxe`),
      })
    )
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: PROPERTY_CATEGORY.rowAction.edit,
      })
    )
    const dialog = await screen.findByRole("dialog")
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Nom/ }), {
      target: { value: "Prestige" },
    })
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: PROPERTY_CATEGORY.button.submitUpdate,
      })
    )
    await waitFor(() =>
      expect(updateCategory).toHaveBeenCalledWith("c2", {
        name: "Prestige",
        isVisible: false,
      })
    )
  })

  test("la sélection groupée supprime par la route de la collection ; un échec partiel avertit", async () => {
    removeCategories.mockResolvedValue({
      success: ["c1"],
      fail: [{ id: "c2", reason: "Catégorie de bien introuvable." }],
    })
    renderPage("?view=categories")
    await selectPage("Coup de cœur")
    fireEvent.click(
      await screen.findByRole("button", {
        name: PROPERTY_CATEGORY.button.deleteMany,
      })
    )
    const confirmation = await screen.findByRole("alertdialog")
    expect(confirmation).toHaveTextContent("Supprimer 2 catégories de biens ?")
    fireEvent.click(
      within(confirmation).getByRole("button", {
        name: PROPERTY_CATEGORY.button.delete,
      })
    )

    await waitFor(() =>
      expect(removeCategories).toHaveBeenCalledWith(["c1", "c2"])
    )
    expect(removeCategory).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: PROPERTY_CATEGORY.partial.deleteMany,
        description: "Catégorie de bien introuvable.",
      })
    )
  })

  test("aucune catégorie : l'état vide l'explique", async () => {
    fetchCategories.mockResolvedValue(page([]))
    renderPage("?view=categories")
    expect(
      await screen.findByText(PROPERTY_CATEGORY.empty.title)
    ).toBeInTheDocument()
  })
})
