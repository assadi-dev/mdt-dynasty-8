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
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { APP_PAGES } from "@/core/page-and-routes"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY, PROPERTY_FALLBACK_IMAGE } from "@/constants/property"

import { PropertiesPageClient } from "../components/properties-page-client"
import { PropertiesMock } from "../mocks/properties.mock"
import { mockCategoryId, mockTypeId } from "../mocks/property-options.mock"
import type { PropertyAbilities } from "../types/property"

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

// Le défilement infini s'appuie sur `IntersectionObserver` : on le remplace par un observateur que le test
// déclenche (`reachBottom`), comme si le repère sous la grille arrivait à l'écran.
type Callback = (entries: { isIntersecting: boolean }[]) => void
let observers: { callback: Callback; disconnected: boolean }[] = []

class FakeIntersectionObserver {
  private readonly entry: { callback: Callback; disconnected: boolean }
  constructor(callback: Callback) {
    this.entry = { callback, disconnected: false }
    observers.push(this.entry)
  }
  observe() {}
  unobserve() {}
  takeRecords() {
    return []
  }
  disconnect() {
    this.entry.disconnected = true
  }
}

const reachBottom = () =>
  act(() => {
    for (const observer of observers) {
      if (!observer.disconnected) observer.callback([{ isIntersecting: true }])
    }
  })

// Le Select, le menu et la case de Base UI réagissent aux événements de pointeur complets.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderCards({
  abilities = ALL,
  searchParams = "",
}: { abilities?: PropertyAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={`?vue=cartes${searchParams.replace("?", "&")}`}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <ModalProvider>
          <PropertiesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

const grid = () => screen.findByRole("list", { name: PROPERTY.card.list })

// Les cartes affichées (un `li` par bien), dans l'ordre : le nom de chacune.
const cardNames = async () =>
  within(await grid())
    .getAllByRole("listitem")
    .filter((item) => !item.hasAttribute("aria-hidden"))
    .map((item) => item.querySelector("[title]")?.textContent)

// Attend que la grille montre exactement ces cartes (le chargement précède l'affichage).
const expectCards = (names: string[]) =>
  waitFor(async () => expect(await cardNames()).toEqual(names))

const cardOf = async (name: string) => {
  const found = within(await grid())
    .getAllByRole("listitem")
    .find((item) => within(item).queryByText(name))
  if (!found) throw new Error(`carte « ${name} » absente`)
  return found
}

// Huit biens de plus : avec les cinq du mock, 13 biens, donc une deuxième page (12 par page).
async function addProperties(count: number) {
  for (let index = 1; index <= count; index++) {
    await PropertiesMock.create({
      name: `Bien ${String(index).padStart(2, "0")}`,
      typeId: mockTypeId(0),
      categoryId: mockCategoryId(0),
      tagline: "Un bien de plus",
      description: "",
      isFurnished: false,
      chestType: "none",
      chestCapacity: null,
      address: `${index} Rue de Test, Quartier ${index}`,
      commercialMode: "sale",
      salePrice: 1000 * index,
      isOnline: true,
      isAvailable: true,
      photos: [{ id: `extra-${index}`, name: "x.jpg" }],
    })
  }
}

// Les noms de tous les biens dans l'ordre de la liste (les plus récents d'abord) : l'ordre de ceux qu'on vient de
// créer dans la même milliseconde ne se devine pas (le mock les départage par id, comme la base), on le lit donc
// dans le mock plutôt que de l'écrire.
const allNames = async () =>
  (
    await PropertiesMock.list({
      pageSize: 100,
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  ).items.map((item) => item.name)

const SEED_NEWEST_FIRST = [
  "Maison Grapeseed",
  "Bureau Downtown",
  "Garage Strawberry",
  "Loft Vinewood Hills",
  "Villa Vespucci Beach",
]

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
  observers = []
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
})
afterEach(() => {
  // Les espions de `PropertiesMock.list` se rendent même quand un test échoue avant sa propre restauration.
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("vue cartes", () => {
  test("une carte par bien, les plus récents d'abord", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)
  })

  test("la carte : « Type · Catégorie · Quartier », le loyer et le prix de vente, « — » quand le mode ne les comprend pas", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    // Loft Vinewood Hills : en vente seule (pas de loyer), type « Appartement », catégorie « Résidentiel ».
    const loft = await waitFor(async () => {
      const card = await cardOf("Loft Vinewood Hills")
      // Le type et la catégorie se lisent dans les listes de choix, chargées à part.
      if (!within(card).queryByText(/Appartement/)) throw new Error("attente")
      return card
    })
    expect(
      within(loft).getByText("Appartement · Résidentiel · Vinewood")
    ).toBeInTheDocument()
    expect(
      within(loft).getByText(PROPERTY.card.rentalPrice)
    ).toBeInTheDocument()
    expect(within(loft).getByText(PROPERTY.card.salePrice)).toBeInTheDocument()
    expect(within(loft).getByText(PROPERTY.noValue)).toBeInTheDocument()
    expect(within(loft).getByText(/^\$450\s000$/)).toBeInTheDocument()
  })

  test("sans type ni adresse : la ligne ne garde que la catégorie ; sans photo : l'image de secours", async () => {
    await PropertiesMock.create({
      name: "Cabane Sandy",
      typeId: null,
      categoryId: mockCategoryId(1),
      tagline: "Petite cabane au bord du lac",
      description: "",
      isFurnished: false,
      chestType: "none",
      chestCapacity: null,
      address: null,
      commercialMode: "rental",
      rentalPrice: 100,
      isOnline: false,
      isAvailable: true,
      photos: [{ id: "cabane", name: "c.jpg" }],
    })
    const { id } = (await PropertiesMock.list({ search: "Cabane" })).items[0]
    await PropertiesMock.clearPhotos(id)
    renderCards()

    const card = await waitFor(async () => {
      const found = await cardOf("Cabane Sandy")
      if (!within(found).queryByText(/Commercial/)) throw new Error("attente")
      return found
    })
    // Ni type, ni quartier : la catégorie seule, sans point médian.
    expect(within(card).getByText("Commercial")).toBeInTheDocument()
    expect(card.querySelector("img")).toHaveAttribute(
      "src",
      PROPERTY_FALLBACK_IMAGE
    )
  })

  test("la pastille d'état : un seul état, par priorité (hors ligne, puis indisponible, puis en ligne)", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    // Le libellé « En ligne » est aussi celui d'un interrupteur du pied : on lit la pastille elle-même.
    const badge = async (name: string) =>
      (await cardOf(name)).querySelector("[data-slot=property-status]")
    // Maison : hors ligne et indisponible -> « Hors ligne ». Garage : en ligne, indisponible -> « Indisponible ».
    expect(await badge("Maison Grapeseed")).toHaveTextContent(
      PROPERTY.card.status.offline
    )
    expect(await badge("Garage Strawberry")).toHaveTextContent(
      PROPERTY.card.status.unavailable
    )
    expect(await badge("Bureau Downtown")).toHaveTextContent(
      PROPERTY.card.status.online
    )
  })

  test("hors ligne, la photo est assombrie d'un voile ; en ligne, non", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    const veil = (card: HTMLElement) =>
      card.querySelector("div[aria-hidden='true'].absolute")
    expect(veil(await cardOf("Maison Grapeseed"))).toHaveClass(
      "bg-background/65"
    )
    expect(veil(await cardOf("Bureau Downtown"))).toBeNull()
  })

  test("la barre d'outils : recherche, sélecteur de vue (cartes actif), « Filtres », « Ajouter » ; ni « Colonnes » ni cases à cocher", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    expect(
      screen.getByRole("searchbox", { name: PROPERTY.search.label })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: PROPERTY.view.cards })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", {
        name: new RegExp(`^${PROPERTY.filter.button}`),
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: PROPERTY.button.createLabel })
    ).toHaveAttribute("href", APP_PAGES.propertiesEditor.path)
    expect(
      screen.queryByRole("button", { name: LIST.table.columnsLabel })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
  })

  test("sans le droit de créer, « Ajouter » est masqué", async () => {
    renderCards({ abilities: { ...ALL, canCreate: false } })
    await expectCards(SEED_NEWEST_FIRST)

    expect(
      screen.queryByRole("link", { name: PROPERTY.button.createLabel })
    ).not.toBeInTheDocument()
  })
})

describe("défilement infini", () => {
  test("12 cartes d'abord, « 12 sur 13 biens chargés » ; arriver en bas charge la page suivante, puis « 13 biens »", async () => {
    await addProperties(8)
    renderCards()

    const names = await allNames()
    await expectCards(names.slice(0, 12))
    expect(screen.getByText(PROPERTY.card.loaded(12, 13))).toBeInTheDocument()

    reachBottom()

    await expectCards(names)
    expect(screen.getByText(PROPERTY.card.all(13))).toBeInTheDocument()
    expect(screen.queryByText(/biens chargés/)).not.toBeInTheDocument()
  })

  test("tant que la page n'est pas là, une seule demande part même si le repère reste en vue", async () => {
    await addProperties(8)
    const list = vi.spyOn(PropertiesMock, "list")
    renderCards()
    const names = await allNames()
    await expectCards(names.slice(0, 12))
    list.mockClear()

    reachBottom()
    reachBottom()
    await expectCards(names)

    const pages = list.mock.calls.map(([query]) => query?.page)
    expect(pages).toEqual([2])
  })

  test("une fois tout chargé, arriver en bas ne demande plus rien", async () => {
    const list = vi.spyOn(PropertiesMock, "list")
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    // 5 biens : une seule page.
    expect(screen.getByText(PROPERTY.card.all(5))).toBeInTheDocument()
    list.mockClear()
    reachBottom()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(list).not.toHaveBeenCalled()
  })

  test("la page suivante qui échoue garde les cartes et propose « Réessayer »", async () => {
    await addProperties(8)
    // Les noms se lisent avant l'espion : sa deuxième demande est celle de la page suivante, pas celle-ci.
    const names = await allNames()
    const original = PropertiesMock.list.bind(PropertiesMock)
    let calls = 0
    vi.spyOn(PropertiesMock, "list").mockImplementation(async (query) => {
      calls += 1
      if (calls === 2) throw new Error("panne")
      return original(query)
    })
    renderCards()
    await expectCards(names.slice(0, 12))

    reachBottom()

    const retry = await screen.findByRole("button", { name: LIST.error.retry })
    // Les douze cartes sont toujours là.
    expect(await cardNames()).toHaveLength(12)

    press(retry)
    await expectCards(names)
  })
})

describe("recherche, filtres et états", () => {
  test("la recherche filtre les cartes et s'écrit dans l'URL, sans quitter la vue", async () => {
    const { lastUrl } = renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    fireEvent.change(
      screen.getByRole("searchbox", { name: PROPERTY.search.label }),
      { target: { value: "garage" } }
    )

    await expectCards(["Garage Strawberry"])
    expect(lastUrl()).toContain("search=garage")
    expect(lastUrl()).toContain("vue=cartes")
    expect(screen.getByText(PROPERTY.card.all(1))).toBeInTheDocument()
  })

  test("un filtre de l'URL s'applique aux cartes, avec la pastille du nombre de filtres", async () => {
    renderCards({ searchParams: "?isOnline=false" })

    await expectCards(["Maison Grapeseed"])
    expect(
      screen.getByRole("button", {
        name: `${PROPERTY.filter.button}${PROPERTY.filter.active(1)}`,
      })
    ).toBeInTheDocument()
  })

  test("un filtre qui ne laisse aucun bien le dit, et « Effacer » le retire", async () => {
    renderCards({ searchParams: "?isOnline=false&isAvailable=true" })

    expect(
      await screen.findByText(PROPERTY.list.searchTitle)
    ).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: PROPERTY.card.list })).toBeNull()

    press(screen.getByRole("button", { name: PROPERTY.list.resetFilters }))

    await expectCards(SEED_NEWEST_FIRST)
  })

  test("sans aucun bien, l'état vide invite à en ajouter un", async () => {
    const { items } = await PropertiesMock.list({ pageSize: 100 })
    for (const { id } of items) await PropertiesMock.remove(id)
    renderCards()

    expect(
      await screen.findByText(PROPERTY.list.emptyTitle)
    ).toBeInTheDocument()
  })

  test("le premier chargement qui échoue montre « Réessayer »", async () => {
    vi.spyOn(PropertiesMock, "list").mockRejectedValueOnce(new Error("panne"))
    renderCards()

    press(await screen.findByRole("button", { name: LIST.error.retry }))

    await expectCards(SEED_NEWEST_FIRST)
  })
})

describe("dans une carte", () => {
  test("les interrupteurs basculent le bien : la pastille d'état suit", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    // Garage : en ligne mais indisponible. Le rendre disponible fait passer sa pastille à « En ligne ».
    const card = await cardOf("Garage Strawberry")
    expect(
      within(card).getByText(PROPERTY.card.status.unavailable)
    ).toBeInTheDocument()
    press(
      within(card).getByRole("switch", {
        name: "Disponible : Garage Strawberry",
      })
    )

    await waitFor(async () =>
      expect(
        within(await cardOf("Garage Strawberry")).getByText(
          PROPERTY.card.status.online
        )
      ).toBeInTheDocument()
    )
    expect(
      (await PropertiesMock.list({ search: "Garage" })).items[0]
    ).toMatchObject({ isAvailable: true })
  })

  test("sans le droit de modifier, les interrupteurs sont grisés et le menu n'a que « Supprimer »", async () => {
    renderCards({ abilities: { ...ALL, canUpdate: false } })
    await expectCards(SEED_NEWEST_FIRST)

    const card = await cardOf("Bureau Downtown")
    expect(
      within(card).getByRole("switch", { name: "En ligne : Bureau Downtown" })
    ).toHaveAttribute("data-disabled")

    press(
      within(card).getByRole("button", {
        name: `${LIST.table.actionsFor} Bureau Downtown`,
      })
    )
    expect(
      (await screen.findAllByRole("menuitem")).map((item) => item.textContent)
    ).toEqual([PROPERTY.rowAction.delete])
  })

  const openMenu = async (name: string) =>
    press(
      within(await cardOf(name)).getByRole("button", {
        name: `${LIST.table.actionsFor} ${name}`,
      })
    )

  test("le « ⋮ » : « Modifier » puis « Supprimer » en dernier ; « Modifier » ouvre l'éditeur du bien", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)
    const id = (await PropertiesMock.list({ search: "Garage" })).items[0].id

    await openMenu("Garage Strawberry")
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      PROPERTY.rowAction.edit,
      PROPERTY.rowAction.delete,
    ])

    press(items[0])
    expect(router.push).toHaveBeenCalledWith(APP_PAGES.propertyEditor(id).path)
  })

  test("« Supprimer » demande confirmation, puis retire la carte", async () => {
    renderCards()
    await expectCards(SEED_NEWEST_FIRST)

    await openMenu("Garage Strawberry")
    press(
      await screen.findByRole("menuitem", { name: PROPERTY.rowAction.delete })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("Garage Strawberry")).toBeInTheDocument()
    press(within(dialog).getByRole("button", { name: PROPERTY.button.delete }))

    await expectCards(
      SEED_NEWEST_FIRST.filter((name) => name !== "Garage Strawberry")
    )
  })

  test("sans aucun droit, pas de menu « ⋮ »", async () => {
    renderCards({
      abilities: {
        canCreate: false,
        canUpdate: false,
        canDelete: false,
        canUpdateAvailability: false,
      },
    })
    await expectCards(SEED_NEWEST_FIRST)

    expect(
      screen.queryByRole("button", { name: new RegExp(LIST.table.actionsFor) })
    ).not.toBeInTheDocument()
  })
})
