import {
  QueryClient,
  QueryClientProvider,
  type QueryClient as QueryClientType,
} from "@tanstack/react-query"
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

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { CATALOG } from "@/constants/catalog"
import { DECORATOR } from "@/constants/decorator"
import type {
  PublicDecorator,
  PublicDecoratorCollection,
  PublicDecoratorDetail,
} from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { getQueryClient } from "@/lib/query-client"
import { toast } from "@/lib/toaster"

import { DecoratorsPageClient } from "../components/decorators-page-client"
import Page from "../page"

// Le service tire l'accès à la base : seul le préchargement de `page.tsx` l'appelle, on le remplace. Le navigateur, lui, passe
// par la route (`fetch`, remplacé par `stubRoute`) : la voie réseau et la validation de la réponse sont celles de la vraie page.
vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: { catalogCollections: vi.fn(), collections: vi.fn() },
}))

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

// `page.tsx` exporte aussi ses métadonnées, dont le helper lit l'environnement validé (absent des tests).
vi.mock("@/lib/page-metadata", () => ({ generateTitleMetadata: vi.fn() }))

const serverCatalog = vi.mocked(DecoratorsServicesImpl.catalogCollections)

// Le défilement infini s'appuie sur `IntersectionObserver` : un observateur que le test déclenche (`reachBottom`), comme si
// le pied de liste arrivait à l'écran.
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

function decorator(id: string, overrides: Partial<PublicDecorator> = {}) {
  return {
    id,
    firstName: "Rose",
    lastName: id,
    decorationType: "Classique revisité",
    photoUrl: `/api/v1/media?key=photos%2Fdecorators%2F${id}.jpg`,
    ...overrides,
  } satisfies PublicDecorator
}

function catalogPage(
  items: PublicDecorator[],
  {
    total = items.length,
    page = 1,
    pageSize = 12,
  }: { total?: number; page?: number; pageSize?: number } = {}
): PublicDecoratorCollection {
  return {
    items,
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  }
}

const DETAIL_PATH = /^\/api\/v1\/decorator\/([^/]+)\/catalog$/

function stubRoute(
  catalog: (params: URLSearchParams) => Response | Promise<Response>,
  // La fiche d'un décorateur (la fenêtre de sa carte) : sans cette route, 404.
  detail?: (id: string) => Response | Promise<Response>
) {
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost")
    if (url.pathname === "/api/v1/decorators/catalog") {
      return catalog(url.searchParams)
    }
    const id = DETAIL_PATH.exec(url.pathname)?.[1]
    if (detail && id) return detail(decodeURIComponent(id))
    return Response.json({ message: "Introuvable." }, { status: 404 })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const catalogCalls = (fetchMock: ReturnType<typeof stubRoute>) =>
  fetchMock.mock.calls
    .map(([input]) => new URL(input, "http://localhost"))
    .map((url): Record<string, string> => ({
      path: url.pathname,
      ...Object.fromEntries(url.searchParams),
    }))

function renderPage({
  searchParams = "",
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
  children = <DecoratorsPageClient />,
}: {
  searchParams?: string
  queryClient?: QueryClientType
  children?: React.ReactNode
} = {}) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : la fenêtre d'un décorateur s'ouvre par le ModalProvider. */}
        <ModalProvider>{children}</ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

const cardNames = () =>
  screen
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent)

const status = () => screen.getByRole("status")

const CARDS_LABEL = "Les décorateurs de l'agence"

const panel = () =>
  screen.getByRole("search", { name: "Rechercher et trier les décorateurs" })
const searchField = () =>
  within(panel()).getByRole("searchbox", { name: "Rechercher un décorateur" })
const sortSelect = () =>
  within(panel()).getByRole("combobox", { name: "Trier les décorateurs" })

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

async function chooseSort(option: string) {
  click(sortSelect())
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

beforeEach(() => {
  observers = []
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  serverCatalog.mockReset()
})

describe("rendu", () => {
  test("l'en-tête, le compteur et une carte par décorateur, nommés « Prénom Nom »", async () => {
    stubRoute(() =>
      Response.json(
        catalogPage([decorator("a"), decorator("b")], { total: 30 })
      )
    )
    renderPage()

    expect(
      screen.getByRole("heading", { level: 1, name: "Nos Décorateurs" })
    ).toBeInTheDocument()
    await screen.findByText("Rose a")
    expect(cardNames()).toEqual(["Rose a", "Rose b"])
    expect(screen.getByText("30")).toBeInTheDocument()
    expect(screen.getByText("décorateurs")).toBeInTheDocument()
    expect(status()).toHaveTextContent("2 décorateurs affichés sur 30")
    // Le panneau : la recherche et le tri, sans bouton ni liste des styles.
    expect(searchField()).toHaveAttribute("type", "search")
    expect(searchField()).toHaveValue("")
    expect(sortSelect()).toHaveTextContent("Plus récents")
    expect(within(panel()).queryAllByRole("combobox")).toHaveLength(1)
    expect(within(panel()).queryByRole("button")).not.toBeInTheDocument()
  })

  test("le compteur s'accorde au singulier et le pied de liste dit que tout est affiché", async () => {
    stubRoute(() => Response.json(catalogPage([decorator("a")])))
    renderPage()
    await screen.findByText("Rose a")

    expect(screen.getByText("décorateur")).toBeInTheDocument()
    expect(status()).toHaveTextContent("Le seul décorateur est affiché")
  })

  test("sans photo, ses initiales restent ; aucune image de repli d'un bien", async () => {
    stubRoute(() =>
      Response.json(
        catalogPage([
          decorator("Lyons", {
            firstName: "Romy",
            photoUrl: null,
            decorationType: "",
          }),
        ])
      )
    )
    renderPage()
    await screen.findByText("Romy Lyons")

    expect(screen.getByText("RL")).toBeInTheDocument()
    expect(document.querySelector("article img")).toBeNull()
  })

  test("la première demande : la taille de page et le tri par défaut (les plus récents), vers la route sans coordonnées", async () => {
    const fetchMock = stubRoute(() =>
      Response.json(catalogPage([decorator("a")]))
    )
    renderPage()
    await screen.findByText("Rose a")

    expect(catalogCalls(fetchMock)).toEqual([
      {
        path: "/api/v1/decorators/catalog",
        pageSize: "12",
        orderBy: "createdAt",
        orderDirection: "desc",
        page: "1",
      },
    ])
  })
})

describe("défilement infini", () => {
  const firstPage = Array.from({ length: 12 }, (_, index) =>
    decorator(`p1-${index}`)
  )

  test("le pied de liste arrive à l'écran : la page suivante s'ajoute, jusqu'à la dernière", async () => {
    const fetchMock = stubRoute((params) =>
      Response.json(
        params.get("page") === "1"
          ? catalogPage(firstPage, { total: 13 })
          : catalogPage([decorator("p2-0")], { total: 13, page: 2 })
      )
    )
    renderPage()
    await screen.findByText("Rose p1-0")
    expect(status()).toHaveTextContent("12 décorateurs affichés sur 13")

    reachBottom()
    await screen.findByText("Rose p2-0")

    expect(cardNames()).toHaveLength(13)
    expect(status()).toHaveTextContent("Les 13 décorateurs sont affichés")
    expect(catalogCalls(fetchMock).map((call) => call.page)).toEqual(["1", "2"])

    // Plus de page : l'observateur est coupé, plus aucune demande.
    reachBottom()
    expect(catalogCalls(fetchMock)).toHaveLength(2)
  })

  test("pendant le chargement de la page suivante : une rangée de squelettes, pas de spinner", async () => {
    let release = () => {}
    stubRoute((params) =>
      params.get("page") === "1"
        ? Response.json(catalogPage(firstPage, { total: 13 }))
        : new Promise((resolve) => {
            release = () =>
              resolve(
                Response.json(
                  catalogPage([decorator("p2-0")], { total: 13, page: 2 })
                )
              )
          })
    )
    renderPage()
    await screen.findByText("Rose p1-0")

    reachBottom()
    await waitFor(() =>
      expect(status()).toHaveTextContent("Chargement des décorateurs suivants…")
    )
    const loading = document.querySelector("[data-catalog-loading]")
    expect(loading).not.toBeNull()
    // Un squelette par décorateur attendu (13 − 12 = 1), dans la grille des cartes : chaque carte prend la place exacte
    // d'un squelette, rien ne bouge en dessous.
    expect(loading?.children).toHaveLength(1)
    expect(loading?.firstElementChild?.children).toHaveLength(1)
    expect(document.querySelector(".animate-spin")).toBeNull()

    release()
    await screen.findByText("Rose p2-0")
    expect(document.querySelector("[data-catalog-loading]")).toBeNull()
  })

  test("la page suivante échoue : les cartes restent, et le pied de liste propose de réessayer", async () => {
    let fail = true
    stubRoute((params) => {
      if (params.get("page") === "1") {
        return Response.json(catalogPage(firstPage, { total: 13 }))
      }
      return fail
        ? Response.json({ message: "Panne." }, { status: 500 })
        : Response.json(
            catalogPage([decorator("p2-0")], { total: 13, page: 2 })
          )
    })
    renderPage()
    await screen.findByText("Rose p1-0")

    reachBottom()
    await screen.findByText("Impossible de charger la suite.")
    expect(cardNames()).toHaveLength(12)
    // Pas de page d'erreur à la place de la grille.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()

    fail = false
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))
    await screen.findByText("Rose p2-0")
    expect(cardNames()).toHaveLength(13)
  })

  test("un décorateur inscrit entre deux pages ne fait pas de doublon", async () => {
    stubRoute((params) =>
      Response.json(
        params.get("page") === "1"
          ? catalogPage(firstPage, { total: 14 })
          : catalogPage([firstPage[11], decorator("p2-0")], {
              total: 14,
              page: 2,
            })
      )
    )
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    renderPage()
    await screen.findByText("Rose p1-0")

    reachBottom()
    await screen.findByText("Rose p2-0")

    expect(cardNames()).toHaveLength(13)
    expect(new Set(cardNames()).size).toBe(13)
    expect(error).not.toHaveBeenCalled()
  })
})

describe("états sans cartes", () => {
  test("premier chargement : deux rangées de squelettes, sans spinner ni compteur", () => {
    stubRoute(() => new Promise(() => {}))
    renderPage()

    const loading = document.querySelector("[data-catalog-loading]")
    expect(loading).not.toBeNull()
    expect(loading?.children).toHaveLength(2)
    expect(document.querySelector(".animate-spin")).toBeNull()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(document.querySelector("[data-catalog-count]")).toBeNull()
  })

  test("erreur sans données : le message et « Réessayer », qui relit la route", async () => {
    let fail = true
    stubRoute(() =>
      fail
        ? Response.json({ message: "Panne." }, { status: 500 })
        : Response.json(catalogPage([decorator("a")]))
    )
    renderPage()

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))
    await screen.findByText("Rose a")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  test("aucun décorateur, sans recherche : son propre texte, sans bouton ni pied de liste", async () => {
    stubRoute(() => Response.json(catalogPage([])))
    renderPage()

    expect(
      await screen.findByText("Aucun décorateur pour l'instant")
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Effacer la recherche" })
    ).not.toBeInTheDocument()
    expect(document.querySelector("[data-catalog-status]")).toBeNull()
    expect(screen.getByText("0")).toBeInTheDocument()
    expect(screen.getByText("décorateur")).toBeInTheDocument()
  })

  test("une réponse qui ne respecte pas le schéma est une erreur", async () => {
    stubRoute(() => Response.json({ items: "oups" }))
    renderPage()
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })
})

// La fenêtre d'un décorateur, ouverte au clic sur sa carte : ses coordonnées sont publiques (décidé le 11/11/2026) mais lues à
// la demande, une fiche à la fois ; ni la liste ni le HTML préchargé n'en portent.
describe("fenêtre d'un décorateur", () => {
  const DETAIL = CATALOG.decoratorsPage.detail
  const writeText = vi.fn()

  const detailOf = (
    id: string,
    overrides: Partial<PublicDecoratorDetail> = {}
  ): PublicDecoratorDetail => ({
    ...decorator(id),
    works: [],
    phone: "555-2901",
    email: "rose@mail.fb",
    experience: "Confirmé",
    averageCreationTime: "Quelques heures / Jours",
    ...overrides,
  })

  const detailCalls = (fetchMock: ReturnType<typeof stubRoute>) =>
    catalogCalls(fetchMock).filter((call) => DETAIL_PATH.test(call.path))

  const openCard = (name: string) =>
    fireEvent.click(
      screen.getByRole("button", { name: `${DETAIL.open} ${name}` })
    )

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
  })

  test("avant le clic, aucune coordonnée n'est lue : la grille n'appelle que la liste publique", async () => {
    const fetchMock = stubRoute(
      () => Response.json(catalogPage([decorator("a"), decorator("b")])),
      (id) => Response.json(detailOf(id))
    )
    renderPage()
    await screen.findByText("Rose a")

    expect(detailCalls(fetchMock)).toEqual([])
    expect(screen.queryByText("555-2901")).not.toBeInTheDocument()
  })

  test("un clic sur la carte ouvre une fenêtre nommée « Prénom Nom » et lit la fiche de ce décorateur seul", async () => {
    const fetchMock = stubRoute(
      () => Response.json(catalogPage([decorator("a"), decorator("b")])),
      (id) => Response.json(detailOf(id))
    )
    renderPage()
    await screen.findByText("Rose a")

    openCard("Rose b")

    const dialog = await screen.findByRole("dialog", { name: "Rose b" })
    expect(within(dialog).getByText("Classique revisité")).toBeInTheDocument()
    expect(await within(dialog).findByText("555-2901")).toBeInTheDocument()
    expect(within(dialog).getByText("rose@mail.fb")).toBeInTheDocument()
    expect(within(dialog).getByText("Confirmé")).toBeInTheDocument()
    expect(
      within(dialog).getByText("Quelques heures / Jours")
    ).toBeInTheDocument()
    expect(detailCalls(fetchMock).map((call) => call.path)).toEqual([
      "/api/v1/decorator/b/catalog",
    ])
  })

  test("pendant la lecture, le nom et le style sont déjà là, avec un chargement", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      () => new Promise<Response>(() => {})
    )
    renderPage()
    await screen.findByText("Rose a")

    openCard("Rose a")

    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    expect(within(dialog).getByText("Classique revisité")).toBeInTheDocument()
    expect(
      within(dialog).getByRole("status", { name: DETAIL.loading })
    ).toBeInTheDocument()
  })

  test("les champs que le décorateur n'a pas renseignés : « Non renseigné »", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      (id) =>
        Response.json(
          detailOf(id, { email: "", experience: "", averageCreationTime: "" })
        )
    )
    renderPage()
    await screen.findByText("Rose a")

    openCard("Rose a")

    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    await within(dialog).findByText("555-2901")
    expect(within(dialog).getAllByText(DETAIL.noValue)).toHaveLength(3)
    // Rien à copier pour un champ vide.
    expect(
      within(dialog).queryByRole("button", { name: DETAIL.copyEmail })
    ).not.toBeInTheDocument()
  })

  test("copier le numéro et l'email : un toast chacun", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      (id) => Response.json(detailOf(id))
    )
    renderPage()
    await screen.findByText("Rose a")
    openCard("Rose a")
    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    await within(dialog).findByText("555-2901")

    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: DETAIL.copyPhone })
      )
    })
    expect(writeText).toHaveBeenLastCalledWith("555-2901")
    expect(toast.success).toHaveBeenLastCalledWith({
      title: DETAIL.success.copyPhone,
    })

    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: DETAIL.copyEmail })
      )
    })
    expect(writeText).toHaveBeenLastCalledWith("rose@mail.fb")
    expect(toast.success).toHaveBeenLastCalledWith({
      title: DETAIL.success.copyEmail,
    })
  })

  test("un décorateur retiré entre-temps (404) : le message, sans « Réessayer »", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      () =>
        Response.json(
          { message: "Décorateur introuvable.", reason: "not_found" },
          { status: 404 }
        )
    )
    renderPage()
    await screen.findByText("Rose a")

    openCard("Rose a")

    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    expect(await within(dialog).findByText(DETAIL.notFound)).toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", { name: DETAIL.retry })
    ).not.toBeInTheDocument()
  })

  test("une panne de lecture : « Réessayer » relit la fiche", async () => {
    let attempts = 0
    const fetchMock = stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      (id) => {
        attempts += 1
        return attempts === 1
          ? Response.json({ message: "Panne." }, { status: 500 })
          : Response.json(detailOf(id))
      }
    )
    renderPage()
    await screen.findByText("Rose a")
    openCard("Rose a")
    const dialog = await screen.findByRole("dialog", { name: "Rose a" })

    fireEvent.click(
      await within(dialog).findByRole("button", { name: DETAIL.retry })
    )

    expect(await within(dialog).findByText("555-2901")).toBeInTheDocument()
    expect(detailCalls(fetchMock)).toHaveLength(2)
  })

  test("la croix ferme la fenêtre", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      (id) => Response.json(detailOf(id))
    )
    renderPage()
    await screen.findByText("Rose a")
    openCard("Rose a")
    const dialog = await screen.findByRole("dialog", { name: "Rose a" })

    fireEvent.click(within(dialog).getByRole("button", { name: "Fermer" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  const worksOf = (...ids: string[]) =>
    ids.map((id) => ({ id, url: `/api/v1/media?key=${id}.jpg` }))

  const openDetail = async (works: PublicDecoratorDetail["works"]) => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a")])),
      (id) => Response.json(detailOf(id, { works }))
    )
    renderPage()
    await screen.findByText("Rose a")
    openCard("Rose a")
    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    return {
      dialog,
      button: await within(dialog).findByRole("button", { name: DETAIL.works }),
    }
  }

  test("sans réalisation, « Voir les réalisations » est grisé", async () => {
    const { button } = await openDetail([])

    expect(button).toBeDisabled()
  })

  test("« Voir les réalisations » ouvre la fiche en lecture seule : les images, sans ajout ni gestion", async () => {
    const { button } = await openDetail(worksOf("un", "deux"))

    fireEvent.click(button)

    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: DETAIL.backToProfile })
      ).toBeInTheDocument()
    )
    expect(
      within(dialog).getByRole("button", {
        name: DECORATOR.works.tile(2, 2),
      })
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", {
        name: DECORATOR.works.manage.open,
      })
    ).not.toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", { name: DETAIL.copyPhone })
    ).not.toBeInTheDocument()
  })

  test("la flèche ramène à la fiche du décorateur", async () => {
    const { button } = await openDetail(worksOf("un"))
    fireEvent.click(button)

    fireEvent.click(
      await screen.findByRole("button", { name: DETAIL.backToProfile })
    )

    expect(
      await screen.findByRole("button", { name: DETAIL.copyPhone })
    ).toBeInTheDocument()
  })

  test("sans photo, les initiales tiennent lieu de portrait", async () => {
    stubRoute(
      () => Response.json(catalogPage([decorator("a", { photoUrl: null })])),
      (id) => Response.json(detailOf(id, { photoUrl: null }))
    )
    renderPage()
    await screen.findByText("Rose a")
    openCard("Rose a")

    const dialog = await screen.findByRole("dialog", { name: "Rose a" })
    expect(dialog.querySelector("img")).toBeNull()
    expect(within(dialog).getByText("RA")).toBeInTheDocument()
  })
})

describe("recherche et tri", () => {
  const byName = (params: URLSearchParams) =>
    Response.json(
      params.get("search") === "perez"
        ? catalogPage([decorator("Perez", { firstName: "Sarah" })])
        : catalogPage([decorator("a"), decorator("b")], { total: 2 })
    )

  test("la recherche suit la frappe dans l'URL, mais ne part que 500 ms après la dernière touche", async () => {
    const fetchMock = stubRoute(byName)
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Rose a")
    vi.useFakeTimers()

    fireEvent.change(searchField(), { target: { value: "pe" } })
    await act(() => vi.advanceTimersByTimeAsync(300))
    fireEvent.change(searchField(), { target: { value: "perez" } })
    await act(() => vi.advanceTimersByTimeAsync(499))

    // Le champ et l'URL suivent la frappe ; aucune requête n'est partie pour « pe » ni encore pour « perez ».
    expect(searchField()).toHaveValue("perez")
    expect(onUrlUpdate).toHaveBeenLastCalledWith("?search=perez")
    expect(catalogCalls(fetchMock)).toHaveLength(1)

    await act(() => vi.advanceTimersByTimeAsync(1))
    await act(() => vi.advanceTimersByTimeAsync(50))

    expect(catalogCalls(fetchMock)).toHaveLength(2)
    expect(catalogCalls(fetchMock).at(-1)).toMatchObject({
      search: "perez",
      page: "1",
    })
    expect(cardNames()).toEqual(["Sarah Perez"])
    // Le compteur de l'en-tête suit la recherche.
    expect(document.querySelector("[data-catalog-count]")).toHaveTextContent(
      "1"
    )
  })

  test("Entrée dans le champ n'envoie rien de plus", async () => {
    const fetchMock = stubRoute(byName)
    renderPage()
    await screen.findByText("Rose a")

    fireEvent.change(searchField(), { target: { value: "perez" } })
    const submit = new Event("submit", { bubbles: true, cancelable: true })
    panel().dispatchEvent(submit)

    // Le formulaire ne recharge pas la page, et rien ne part avant la pause.
    expect(submit.defaultPrevented).toBe(true)
    expect(catalogCalls(fetchMock)).toHaveLength(1)
    await screen.findByText("Sarah Perez")
    expect(catalogCalls(fetchMock)).toHaveLength(2)
  })

  test("le tri part tout de suite et s'écrit dans l'URL ; le défaut ne s'y écrit pas", async () => {
    const fetchMock = stubRoute(() =>
      Response.json(catalogPage([decorator("a")]))
    )
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Rose a")

    await chooseSort("Ordre alphabétique")
    // Bien avant les 500 ms de la recherche.
    await waitFor(
      () =>
        expect(catalogCalls(fetchMock).at(-1)).toMatchObject({
          orderBy: "lastName",
          orderDirection: "asc",
        }),
      { timeout: 200 }
    )
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      "?orderBy=lastName&orderDirection=asc"
    )
    expect(sortSelect()).toHaveTextContent("Ordre alphabétique")
  })

  test.each([
    ["Plus anciens", "?orderDirection=asc", "createdAt", "asc"],
    ["Ordre alphabétique inversé", "?orderBy=lastName", "lastName", "desc"],
  ])(
    "« %s » : seules les valeurs hors défaut s'écrivent dans l'URL (%s)",
    async (option, url, orderBy, orderDirection) => {
      const fetchMock = stubRoute(() =>
        Response.json(catalogPage([decorator("a")]))
      )
      const { onUrlUpdate } = renderPage()
      await screen.findByText("Rose a")

      await chooseSort(option)
      await waitFor(() => expect(onUrlUpdate).toHaveBeenLastCalledWith(url))
      await waitFor(() =>
        expect(catalogCalls(fetchMock).at(-1)).toMatchObject({
          orderBy,
          orderDirection,
        })
      )
    }
  )

  test("revenir à « Plus récents » retire le tri de l'URL", async () => {
    stubRoute(() => Response.json(catalogPage([decorator("a")])))
    const { onUrlUpdate } = renderPage({
      searchParams: "?orderBy=lastName&orderDirection=asc",
    })
    await screen.findByText("Rose a")
    expect(sortSelect()).toHaveTextContent("Ordre alphabétique")

    await chooseSort("Plus récents")
    await waitFor(() => expect(onUrlUpdate).toHaveBeenLastCalledWith(""))
  })

  test("pendant le chargement d'une autre recherche, les cartes d'avant restent, atténuées", async () => {
    let release = () => {}
    stubRoute((params) =>
      params.get("search") === "perez"
        ? new Promise((resolve) => {
            release = () => resolve(byName(params))
          })
        : byName(params)
    )
    renderPage()
    await screen.findByText("Rose a")

    fireEvent.change(searchField(), { target: { value: "perez" } })
    const grid = () => screen.getByRole("list", { name: CARDS_LABEL })
    await waitFor(() => expect(grid()).toHaveAttribute("aria-busy", "true"))
    expect(cardNames()).toEqual(["Rose a", "Rose b"])
    expect(grid().className).toContain("opacity-45")

    release()
    await screen.findByText("Sarah Perez")
    expect(grid()).toHaveAttribute("aria-busy", "false")
    expect(grid().className).not.toContain("opacity-45")
  })

  test("aucun résultat pour la recherche : « Effacer la recherche » revient tout de suite à la liste entière", async () => {
    const fetchMock = stubRoute((params) =>
      Response.json(
        params.has("search") ? catalogPage([]) : catalogPage([decorator("a")])
      )
    )
    const { onUrlUpdate } = renderPage({ searchParams: "?search=555-9073" })

    expect(
      await screen.findByText("Aucun décorateur ne correspond")
    ).toBeInTheDocument()
    expect(searchField()).toHaveValue("555-9073")
    expect(screen.getByText("0")).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: "Effacer la recherche" })
    )

    // Sans attendre la pause de la frappe.
    await waitFor(() => expect(cardNames()).toEqual(["Rose a"]), {
      timeout: 200,
    })
    expect(onUrlUpdate).toHaveBeenLastCalledWith("")
    expect(searchField()).toHaveValue("")
    expect(catalogCalls(fetchMock).at(-1)).not.toHaveProperty("search")
  })

  test("une valeur de tri illisible dans l'URL est ignorée : la page s'ouvre sur le défaut", async () => {
    const fetchMock = stubRoute(() =>
      Response.json(catalogPage([decorator("a")]))
    )
    renderPage({ searchParams: "?orderBy=phone&orderDirection=haut" })
    await screen.findByText("Rose a")

    expect(sortSelect()).toHaveTextContent("Plus récents")
    expect(catalogCalls(fetchMock).at(-1)).toMatchObject({
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })
})

describe("préchargement serveur", () => {
  test("`page.tsx` lit le service public (jamais `collections`), et le client ne redemande rien", async () => {
    getQueryClient().clear()
    serverCatalog.mockResolvedValue(catalogPage([decorator("serveur")]))
    const fetchMock = stubRoute(() => Response.json(catalogPage([])))

    const element = await Page({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    })

    expect(serverCatalog).toHaveBeenCalledWith({
      pageSize: 12,
      orderBy: "createdAt",
      orderDirection: "desc",
      page: 1,
    })
    expect(DecoratorsServicesImpl.collections).not.toHaveBeenCalled()

    // Le client du navigateur, avec son `staleTime` : la page préchargée n'est pas redemandée à l'hydratation.
    renderPage({ queryClient: getQueryClient(), children: element })

    expect(screen.getByText("Rose serveur")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    // Les cartes du premier rendu entrent avec la cascade de la page, sans attendre l'écran, après le panneau : au
    // calendrier de `/properties` (0,48 s).
    const card = document.querySelector<HTMLElement>("[data-catalog-card]")
    expect(card?.dataset.enter).toBe("page")
    expect(card?.style.getPropertyValue("--enter-delay")).toBe("0.48s")
    // Le panneau entre à son rang, entre le compteur et les cartes.
    expect(panel().parentElement?.style.getPropertyValue("--enter-delay")).toBe(
      "0.38s"
    )
  })

  test("un lien partagé (recherche et tri) se rouvre tel quel : même requête, même clé, aucune requête du navigateur", async () => {
    getQueryClient().clear()
    serverCatalog.mockResolvedValue(
      catalogPage([decorator("Perez", { firstName: "Sarah" })])
    )
    const fetchMock = stubRoute(() => Response.json(catalogPage([])))
    const searchParams = {
      search: "perez",
      orderBy: "createdAt",
      orderDirection: "desc",
    }

    const element = await Page({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(searchParams),
    })

    expect(serverCatalog).toHaveBeenCalledWith({
      pageSize: 12,
      search: "perez",
      orderBy: "createdAt",
      orderDirection: "desc",
      page: 1,
    })

    renderPage({
      searchParams: `?${new URLSearchParams(searchParams)}`,
      queryClient: getQueryClient(),
      children: element,
    })

    expect(screen.getByText("Sarah Perez")).toBeInTheDocument()
    expect(searchField()).toHaveValue("perez")
    expect(sortSelect()).toHaveTextContent("Plus récents")
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
