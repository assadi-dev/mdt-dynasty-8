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

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"

import { PropertiesPageClient } from "../components/properties-page-client"
import { PropertiesMock } from "../mocks/properties.mock"
import type { PropertyAbilities } from "../types/property"

// Le routeur : « Modifier » ouvre l'éditeur du bien.
const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}))

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ALL: PropertyAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canUpdateAvailability: true,
}

// Les cinq biens du mock, du plus récent au plus ancien (le tri par défaut).
const NEWEST_FIRST = [
  "Maison Grapeseed",
  "Bureau Downtown",
  "Garage Strawberry",
  "Loft Vinewood Hills",
  "Villa Vespucci Beach",
]

// Le Select et le Popover de Base UI réagissent aux événements de pointeur complets.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage({
  abilities = ALL,
  searchParams = "",
}: { abilities?: PropertyAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      {/* `hasMemory` : l'adaptateur garde l'URL entre deux mises à jour, comme le routeur. */}
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <PropertiesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

// Le nom de chaque bien du tableau, dans l'ordre : le texte de la cellule « Bien » (la case à cocher et la
// vignette n'en ont pas).
async function shownNames() {
  const table = await screen.findByRole("table", { name: PROPERTY.table.label })
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map(
      (row) =>
        within(row)
          .getAllByRole("cell")
          .map((cell) => cell.textContent)
          .find((text) => text) ?? ""
    )
}

// Attend que le tableau affiche exactement ces biens (le chargement précède l'affichage).
const expectNames = (names: string[]) =>
  waitFor(async () => expect(await shownNames()).toEqual(names))

// Le bouton « Filtres », avec ou sans le nombre de filtres actifs qui suit son nom (« Filtres, 2 filtres actifs »).
const filtersButton = () =>
  screen.getByRole("button", { name: new RegExp(`^${PROPERTY.filter.button}`) })

const openFilters = async () => {
  press(filtersButton())
  return screen.findByRole("dialog", { name: PROPERTY.filter.title })
}

// Ouvre une liste du panneau, choisit une option, et attend que la liste se referme : une liste rouverte
// avant sa fermeture complète ignore le clic.
async function choose(label: string, option: string) {
  press(screen.getByRole("combobox", { name: label }))
  press(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("PropertiesPageClient — barre d'outils", () => {
  test("la barre suit la maquette : recherche, vue, « Filtres », « Colonnes », « Ajouter »", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    const search = screen.getByRole("searchbox", {
      name: PROPERTY.search.label,
    })
    expect(search).toHaveAttribute("placeholder", PROPERTY.search.placeholder)

    const toggle = screen.getByRole("group", { name: PROPERTY.view.label })
    const filters = screen.getByRole("button", { name: PROPERTY.filter.button })
    const columns = screen.getByRole("button", {
      name: LIST.table.columnsLabel,
    })
    const add = screen.getByRole("link", { name: PROPERTY.button.createLabel })

    // De gauche à droite : recherche, sélecteur de vue, Filtres, Colonnes, Ajouter.
    const inOrder = [search, toggle, filters, columns, add]
    inOrder.slice(1).forEach((element, index) => {
      expect(
        inOrder[index].compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })
  })

  test("le tableau est la vue par défaut ; le sélecteur passe aux cartes (`?vue=cartes`) et revient", async () => {
    const { lastUrl } = renderPage()
    await expectNames(NEWEST_FIRST)

    const tableButton = () =>
      screen.getByRole("button", { name: PROPERTY.view.table })
    const cardsButton = () =>
      screen.getByRole("button", { name: PROPERTY.view.cards })
    expect(tableButton()).toHaveAttribute("aria-pressed", "true")
    expect(cardsButton()).toHaveAttribute("aria-pressed", "false")

    press(cardsButton())
    expect(
      await screen.findByRole("list", { name: PROPERTY.card.list })
    ).toBeInTheDocument()
    expect(lastUrl()).toBe("?vue=cartes")
    expect(cardsButton()).toHaveAttribute("aria-pressed", "true")
    expect(tableButton()).toHaveAttribute("aria-pressed", "false")
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    // Pas de colonnes en vue cartes.
    expect(
      screen.queryByRole("button", { name: LIST.table.columnsLabel })
    ).not.toBeInTheDocument()

    press(tableButton())
    await expectNames(NEWEST_FIRST)
    // Le tableau est la vue par défaut : l'URL n'écrit rien.
    expect(lastUrl()).toBe("")
  })

  test("un lien `?vue=cartes` rouvre directement les cartes", async () => {
    renderPage({ searchParams: "?vue=cartes" })

    expect(
      await screen.findByRole("list", { name: PROPERTY.card.list })
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  test("« Ajouter » est un vrai lien vers l'éditeur, pas un bouton", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    const link = screen.getByRole("link", { name: PROPERTY.button.createLabel })
    expect(link).toHaveAttribute("href", APP_PAGES.propertiesEditor.path)
    expect(link).toHaveAttribute("href", "/properties/editor")
    // Le texte affiché est celui de la maquette ; le nom accessible le contient.
    expect(link).toHaveTextContent(PROPERTY.button.create)
    // Il a l'aspect d'un bouton shadcn (`buttonVariants`) sans en prendre le rôle.
    expect(link).toHaveClass("bg-primary")
    expect(
      screen.queryByRole("button", { name: PROPERTY.button.createLabel })
    ).not.toBeInTheDocument()
  })

  test("sans le droit de créer, le lien est masqué", async () => {
    renderPage({ abilities: { ...ALL, canCreate: false } })
    await expectNames(NEWEST_FIRST)

    expect(
      screen.queryByRole("link", { name: PROPERTY.button.createLabel })
    ).not.toBeInTheDocument()
  })

  test("l'adresse est masquée au premier affichage et se montre par « Colonnes »", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    const table = screen.getByRole("table", { name: PROPERTY.table.label })
    expect(
      within(table).queryByRole("columnheader", {
        name: new RegExp(PROPERTY.column.address),
      })
    ).not.toBeInTheDocument()

    press(screen.getByRole("button", { name: LIST.table.columnsLabel }))
    press(
      await screen.findByRole("menuitemcheckbox", {
        name: PROPERTY.column.address,
      })
    )

    expect(
      await within(table).findByRole("columnheader", {
        name: new RegExp(PROPERTY.column.address),
      })
    ).toBeInTheDocument()
  })

  test("le menu « Colonnes » suit la maquette : titre et compteur, « Bien » verrouillée, « Réinitialiser » et « Tout afficher »", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    press(screen.getByRole("button", { name: LIST.table.columnsLabel }))
    const menu = await screen.findByRole("menu")
    // 7 colonnes sur 8 au premier affichage (« Adresse » est masquée).
    expect(within(menu).getByText(LIST.table.columnsTitle)).toBeInTheDocument()
    expect(within(menu).getByText("7 / 8")).toBeInTheDocument()

    // « Bien » : cochée, grisée, annoncée verrouillée ; elle ne se masque pas.
    const locked = within(menu).getByRole("menuitemcheckbox", {
      name: new RegExp(`^${PROPERTY.column.property}`),
    })
    expect(locked).toHaveAttribute("aria-checked", "true")
    expect(locked).toHaveAttribute("aria-disabled", "true")
    expect(locked).toHaveTextContent(LIST.table.columnLocked)
    press(locked)
    expect(
      within(screen.getByRole("table")).getByRole("columnheader", {
        name: new RegExp(PROPERTY.column.property),
      })
    ).toBeInTheDocument()

    // « Tout afficher » montre l'adresse ; le menu reste ouvert, le compteur suit.
    press(within(menu).getByText(LIST.table.columnsShowAll))
    expect(
      await within(screen.getByRole("table")).findByRole("columnheader", {
        name: new RegExp(PROPERTY.column.address),
      })
    ).toBeInTheDocument()
    expect(within(menu).getByText("8 / 8")).toBeInTheDocument()

    // « Réinitialiser » revient aux colonnes du premier affichage : l'adresse se masque de nouveau.
    press(within(menu).getByText(LIST.table.columnsReset))
    await waitFor(() =>
      expect(
        within(screen.getByRole("table")).queryByRole("columnheader", {
          name: new RegExp(PROPERTY.column.address),
        })
      ).not.toBeInTheDocument()
    )
    expect(within(menu).getByText("7 / 8")).toBeInTheDocument()
  })
})

describe("PropertiesPageClient — panneau « Filtres »", () => {
  test("s'ouvre sur cinq listes, « Réinitialiser » et « Appliquer »", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    const panel = await openFilters()
    const F = PROPERTY.filter
    for (const [label, all] of [
      [F.type.label, F.type.all],
      [F.category.label, F.category.all],
      [F.commercialMode.label, F.commercialMode.all],
      [F.availability.label, F.availability.all],
      [F.online.label, F.online.all],
    ]) {
      // Sans filtre, chaque liste affiche son choix « tous… ».
      expect(
        within(panel).getByRole("combobox", { name: label })
      ).toHaveTextContent(all)
    }
    expect(
      within(panel).getByRole("button", { name: F.reset })
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole("button", { name: F.apply })
    ).toBeInTheDocument()
  })

  test("sans filtre, le bouton n'a pas de pastille ; avec des filtres, elle en donne le nombre", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)

    // Aucun filtre : le bouton ne porte que son nom, sans pastille.
    expect(
      screen.getByRole("button", { name: PROPERTY.filter.button })
    ).toHaveTextContent(/^Filtres$/)
    expect(filtersButton()).not.toHaveClass("text-lux-gold")

    await openFilters()
    await choose(PROPERTY.filter.online.label, PROPERTY.filter.online.offline)
    await choose(
      PROPERTY.filter.availability.label,
      PROPERTY.filter.availability.unavailable
    )
    // Un brouillon n'est pas un filtre : la pastille attend « Appliquer ».
    expect(filtersButton()).toHaveAccessibleName(PROPERTY.filter.button)
    press(screen.getByRole("button", { name: PROPERTY.filter.apply }))

    await waitFor(() =>
      expect(filtersButton()).toHaveAccessibleName(
        `${PROPERTY.filter.button}${PROPERTY.filter.active(2)}`
      )
    )
    // La pastille visuelle affiche « 2 » ; le texte annoncé la complète.
    expect(
      filtersButton().querySelector("[aria-hidden='true']:not(svg)")
    ).toHaveTextContent("2")
    expect(filtersButton()).toHaveClass("text-lux-gold")
  })

  test("un seul filtre s'annonce au singulier ; la recherche ne compte pas", async () => {
    renderPage({ searchParams: "?search=garage&typeId=mock-property-type-002" })
    await expectNames(["Garage Strawberry"])

    expect(filtersButton()).toHaveAccessibleName(
      `${PROPERTY.filter.button}${PROPERTY.filter.active(1)}`
    )
    expect(PROPERTY.filter.active(1)).toBe(", 1 filtre actif")
  })

  test("« Réinitialiser » puis « Appliquer » fait disparaître la pastille", async () => {
    renderPage({ searchParams: "?isOnline=false" })
    await expectNames(["Maison Grapeseed"])
    expect(filtersButton()).toHaveAccessibleName(
      `${PROPERTY.filter.button}${PROPERTY.filter.active(1)}`
    )

    await openFilters()
    press(screen.getByRole("button", { name: PROPERTY.filter.reset }))
    press(screen.getByRole("button", { name: PROPERTY.filter.apply }))

    await expectNames(NEWEST_FIRST)
    await waitFor(() =>
      expect(filtersButton()).toHaveAccessibleName(PROPERTY.filter.button)
    )
  })

  test("les types et les catégories viennent de l'API, avec « tous » en premier", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)
    await openFilters()

    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: PROPERTY.filter.type.label })
      ).toBeEnabled()
    )
    press(screen.getByRole("combobox", { name: PROPERTY.filter.type.label }))
    const options = (await screen.findAllByRole("option")).map(
      (option) => option.textContent
    )
    expect(options[0]).toBe(PROPERTY.filter.type.all)
    // Les types du mock, dans leur ordre d'affichage.
    expect(options.slice(1, 3)).toEqual(["Appartement", "Garage"])
  })

  test("« Appliquer » écrit le filtre dans l'URL, filtre la liste et ferme le panneau", async () => {
    const { lastUrl } = renderPage()
    await expectNames(NEWEST_FIRST)
    await openFilters()

    await choose(PROPERTY.filter.online.label, PROPERTY.filter.online.offline)
    // Tant qu'on n'a pas appliqué, rien ne part : l'URL et la liste n'ont pas bougé.
    expect(lastUrl()).toBe("")
    expect(await shownNames()).toEqual(NEWEST_FIRST)

    press(screen.getByRole("button", { name: PROPERTY.filter.apply }))

    await expectNames(["Maison Grapeseed"])
    expect(lastUrl()).toBe("?isOnline=false")
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("les filtres se combinent (type, mode, disponibilité)", async () => {
    const { lastUrl } = renderPage()
    await expectNames(NEWEST_FIRST)
    await openFilters()

    await choose(PROPERTY.filter.type.label, "Appartement")
    await choose(
      PROPERTY.filter.commercialMode.label,
      PROPERTY.form.commercialModes.both.label
    )
    await choose(
      PROPERTY.filter.availability.label,
      PROPERTY.filter.availability.available
    )
    press(screen.getByRole("button", { name: PROPERTY.filter.apply }))

    await expectNames(["Villa Vespucci Beach"])
    expect(lastUrl()).toMatch(/typeId=mock-property-type-001/)
    expect(lastUrl()).toMatch(/commercialMode=both/)
    expect(lastUrl()).toMatch(/isAvailable=true/)
  })

  test("un filtre de l'URL est déjà choisi à l'ouverture, en or ; « Réinitialiser » vide le brouillon sans l'envoyer", async () => {
    const { lastUrl } = renderPage({ searchParams: "?isOnline=false" })
    await expectNames(["Maison Grapeseed"])

    await openFilters()
    const online = screen.getByRole("combobox", {
      name: PROPERTY.filter.online.label,
    })
    expect(online).toHaveTextContent(PROPERTY.filter.online.offline)
    expect(online).toHaveClass("text-lux-gold")

    press(screen.getByRole("button", { name: PROPERTY.filter.reset }))
    expect(online).toHaveTextContent(PROPERTY.filter.online.all)
    // Pas encore appliqué : la liste reste filtrée.
    expect(await shownNames()).toEqual(["Maison Grapeseed"])
    expect(lastUrl()).toBe("")

    press(screen.getByRole("button", { name: PROPERTY.filter.apply }))
    await expectNames(NEWEST_FIRST)
    expect(lastUrl()).toBe("")
  })

  test("fermer le panneau sans appliquer abandonne le brouillon", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)
    await openFilters()

    await choose(PROPERTY.filter.online.label, PROPERTY.filter.online.offline)
    press(screen.getByRole("button", { name: PROPERTY.filter.close }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    // Rouvert, il repart des filtres de l'URL (aucun).
    await openFilters()
    expect(
      screen.getByRole("combobox", { name: PROPERTY.filter.online.label })
    ).toHaveTextContent(PROPERTY.filter.online.all)
    expect(await shownNames()).toEqual(NEWEST_FIRST)
  })

  test("un filtre qui ne laisse aucun bien le dit, et « Effacer » le retire", async () => {
    const { lastUrl } = renderPage({
      searchParams: "?isOnline=false&isAvailable=true",
    })

    expect(
      await screen.findByText(PROPERTY.list.searchTitle)
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()

    press(screen.getByRole("button", { name: PROPERTY.list.resetFilters }))

    await expectNames(NEWEST_FIRST)
    expect(lastUrl()).toBe("")
  })
})

describe("PropertiesPageClient — recherche et liste", () => {
  test("la recherche filtre la liste et s'écrit dans l'URL", async () => {
    const { lastUrl } = renderPage()
    await expectNames(NEWEST_FIRST)

    fireEvent.change(
      screen.getByRole("searchbox", { name: PROPERTY.search.label }),
      { target: { value: "garage" } }
    )

    await expectNames(["Garage Strawberry"])
    expect(lastUrl()).toBe("?search=garage")
  })

  test("trie par colonne : le loyer, d'abord du plus haut au plus bas (un nombre), puis l'inverse", async () => {
    const { lastUrl } = renderPage()
    await expectNames(NEWEST_FIRST)

    const sortRent = () =>
      press(
        within(screen.getByRole("table")).getByRole("button", {
          name: new RegExp(PROPERTY.column.rentalPrice),
        })
      )

    sortRent()
    // Les biens sans loyer (0) ferment la liste, l'id départage les ex æquo.
    await expectNames([
      "Bureau Downtown",
      "Villa Vespucci Beach",
      "Garage Strawberry",
      "Loft Vinewood Hills",
      "Maison Grapeseed",
    ])
    expect(lastUrl()).toBe("?orderBy=rentalPrice")

    sortRent()
    await expectNames([
      "Loft Vinewood Hills",
      "Maison Grapeseed",
      "Garage Strawberry",
      "Villa Vespucci Beach",
      "Bureau Downtown",
    ])
    expect(lastUrl()).toBe("?orderBy=rentalPrice&orderDirection=asc")
  })

  test("affiche le type, la catégorie et les prix de chaque bien", async () => {
    renderPage()
    await expectNames(NEWEST_FIRST)
    // Les noms viennent des listes de choix, chargées à part.
    const row = await waitFor(() => {
      const found = screen
        .getAllByRole("row")
        .find((candidate) =>
          within(candidate).queryByText("Villa Vespucci Beach")
        )
      if (!found || !within(found).queryByText("Appartement")) {
        throw new Error("liste des types pas encore chargée")
      }
      return found
    })

    expect(within(row).getByText("Appartement")).toBeInTheDocument()
    expect(within(row).getByText("Prestige")).toBeInTheDocument()
    // « $250 » et « $30 000 » (espace insécable fine entre les milliers).
    expect(within(row).getByText("$250")).toBeInTheDocument()
    expect(within(row).getByText(/^\$30\s000$/)).toBeInTheDocument()
  })

  test("un prix que le mode ne comprend pas s'écrit « — »", async () => {
    renderPage({ searchParams: "?commercialMode=sale" })
    await expectNames(["Maison Grapeseed", "Loft Vinewood Hills"])

    const row = screen
      .getAllByRole("row")
      .find((candidate) => within(candidate).queryByText("Loft Vinewood Hills"))
    // Un bien en vente seule n'a pas de loyer.
    expect(
      within(row as HTMLElement).getByText(PROPERTY.noValue)
    ).toBeInTheDocument()
  })

  test("sans aucun bien, l'état vide invite à en ajouter un", async () => {
    const { items } = await PropertiesMock.list({ pageSize: 100 })
    for (const { id } of items) await PropertiesMock.remove(id)
    renderPage()

    expect(
      await screen.findByText(PROPERTY.list.emptyTitle)
    ).toBeInTheDocument()
    expect(screen.getByText(PROPERTY.list.emptyDescription)).toBeInTheDocument()
    expect(
      screen.queryByText(PROPERTY.list.searchTitle)
    ).not.toBeInTheDocument()
  })

  test("une recherche sans résultat est un autre état, avec de quoi la défaire", async () => {
    renderPage({ searchParams: "?search=zzzz" })

    expect(
      await screen.findByText(PROPERTY.list.searchTitle)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: PROPERTY.list.resetFilters })
    ).toBeInTheDocument()
  })
})
