import {
  QueryClient,
  QueryClientProvider,
  type QueryClient as QueryClientType,
} from "@tanstack/react-query"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import type {
  PublicDecorator,
  PublicDecoratorCollection,
} from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { getQueryClient } from "@/lib/query-client"

import { DecoratorsPageClient } from "../components/decorators-page-client"
import Page from "../page"

// Le service tire l'accès à la base : seul le préchargement de `page.tsx` l'appelle, on le remplace. Le navigateur, lui, passe
// par la route (`fetch`, remplacé par `stubRoute`) : la voie réseau et la validation de la réponse sont celles de la vraie page.
vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: { catalogCollections: vi.fn(), collections: vi.fn() },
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

function stubRoute(
  catalog: (params: URLSearchParams) => Response | Promise<Response>
) {
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost")
    if (url.pathname === "/api/v1/decorators/catalog") {
      return catalog(url.searchParams)
    }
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

function renderPage(
  queryClient: QueryClientType = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
  children: React.ReactNode = <DecoratorsPageClient />
) {
  return render(
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const cardNames = () =>
  screen
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent)

const status = () => screen.getByRole("status")

beforeEach(() => {
  observers = []
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
})

afterEach(() => {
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
    // Ni filtre, ni recherche, ni tri.
    expect(screen.queryByRole("search")).not.toBeInTheDocument()
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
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

  test("la première demande ne porte que la taille de page, vers la route sans coordonnées", async () => {
    const fetchMock = stubRoute(() =>
      Response.json(catalogPage([decorator("a")]))
    )
    renderPage()
    await screen.findByText("Rose a")

    expect(catalogCalls(fetchMock)).toEqual([
      { path: "/api/v1/decorators/catalog", pageSize: "12", page: "1" },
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

  test("aucun décorateur : son propre texte, sans bouton de filtre ni pied de liste", async () => {
    stubRoute(() => Response.json(catalogPage([])))
    renderPage()

    expect(
      await screen.findByText("Aucun décorateur pour l'instant")
    ).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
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

describe("préchargement serveur", () => {
  test("`page.tsx` lit le service public (jamais `collections`), et le client ne redemande rien", async () => {
    getQueryClient().clear()
    serverCatalog.mockResolvedValue(catalogPage([decorator("serveur")]))
    const fetchMock = stubRoute(() => Response.json(catalogPage([])))

    const element = await Page()

    expect(serverCatalog).toHaveBeenCalledWith({ pageSize: 12, page: 1 })
    expect(DecoratorsServicesImpl.collections).not.toHaveBeenCalled()

    // Le client du navigateur, avec son `staleTime` : la page préchargée n'est pas redemandée à l'hydratation.
    renderPage(getQueryClient(), element)

    expect(screen.getByText("Rose serveur")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    // Les cartes du premier rendu entrent avec la cascade de la page, sans attendre l'écran.
    const card = document.querySelector<HTMLElement>("[data-catalog-card]")
    expect(card?.dataset.enter).toBe("page")
    // Sans panneau de filtres, la première carte suit le compteur (0,3 s) au pas de 0,1 s : 0,4 s, pas les 0,48 s de
    // `/properties`.
    expect(card?.style.getPropertyValue("--enter-delay")).toBe("0.4s")
  })
})
