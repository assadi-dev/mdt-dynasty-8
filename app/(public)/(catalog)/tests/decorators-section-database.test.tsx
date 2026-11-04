import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { isValidElement } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { getQueryClient } from "@/lib/query-client"

import { DecoratorsContent } from "../components/decorators/decorators-content"
import { DecoratorsSection } from "../components/decorators/decorators-section"
import { SignaturesMock } from "../mocks/signatures.mock"
import { fetchLatestDecoratorsApi } from "../services/decorators.api"
import { loadLatestDecorators } from "../services/decorators.server"

// Le chemin **réel** de la section « Les signatures » : la base, par le service public côté serveur, par la route côté
// navigateur. Le drapeau de mock n'est pas posé ici (c'est `decorators-section.test.tsx` qui le pose, pour juger la mise en
// page). Le service tire l'accès à la base : on le remplace.
vi.mock("@/features/decorators/services", () => ({
  DecoratorsServicesImpl: { latest: vi.fn() },
}))

const latest = vi.mocked(DecoratorsServicesImpl.latest)

const IN_DATABASE = [
  {
    id: "willy",
    firstName: "Willy",
    lastName: "Callahan",
    decorationType: "Classique",
    photoUrl: "/api/v1/media?key=photos/decorators/1.webp",
  },
  {
    id: "sarah",
    firstName: "Sarah",
    lastName: "Perez",
    decorationType: "",
    photoUrl: null,
  },
]

// Embla (le carrousel shadcn) appelle `matchMedia` et `ResizeObserver` dès son montage, que jsdom n'a pas.
beforeEach(() => {
  latest.mockReset()
  latest.mockResolvedValue(IN_DATABASE)
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function stubRoute(body: unknown, init: ResponseInit = { status: 200 }) {
  const fetchMock = vi.fn(async () => Response.json(body, init))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

test("côté serveur, la section lit la base par le service public, pas le mock ni la route", async () => {
  getQueryClient().clear()
  const mock = vi.spyOn(SignaturesMock, "collections")
  const fetchMock = stubRoute([])

  const element = await DecoratorsSection()

  expect(isValidElement(element)).toBe(true)
  expect(latest).toHaveBeenCalledTimes(1)
  expect(mock).not.toHaveBeenCalled()
  // Une URL relative ne se résout pas côté serveur : la section ne passe pas par `fetch`.
  expect(fetchMock).not.toHaveBeenCalled()
})

test("`loadLatestDecorators` rend ce que le service lit", async () => {
  expect(await loadLatestDecorators()).toEqual(IN_DATABASE)
})

test("côté navigateur, la lecture appelle la route publique et valide sa réponse", async () => {
  const fetchMock = stubRoute(IN_DATABASE)

  expect(await fetchLatestDecoratorsApi()).toEqual(IN_DATABASE)

  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/v1/decorators/latest",
    expect.objectContaining({})
  )
  // Rien n'est lu en base par le navigateur.
  expect(latest).not.toHaveBeenCalled()
})

test("la réponse de la route est ramenée à la projection publique : des coordonnées envoyées par erreur sont retirées", async () => {
  stubRoute([{ ...IN_DATABASE[0], phone: "555-2901", email: "rose@mail.fb" }])

  const [decorator] = await fetchLatestDecoratorsApi()

  expect(Object.keys(decorator).sort()).toEqual([
    "decorationType",
    "firstName",
    "id",
    "lastName",
    "photoUrl",
  ])
})

test("la lecture refuse plus de huit décorateurs et une réponse qui n'a pas la forme attendue", async () => {
  const nine = Array.from({ length: 9 }, (_, index) => ({
    ...IN_DATABASE[0],
    id: `decorateur-${index}`,
  }))
  stubRoute(nine)
  await expect(fetchLatestDecoratorsApi()).rejects.toThrow()

  stubRoute([{ id: "sans-nom" }])
  await expect(fetchLatestDecoratorsApi()).rejects.toThrow()
})

test("une erreur de la route est levée avec son statut", async () => {
  stubRoute({ message: "Panne." }, { status: 500 })
  await expect(fetchLatestDecoratorsApi()).rejects.toThrow()
})

test("la section affiche les décorateurs de la base : le portrait de l'un, les initiales de l'autre", async () => {
  stubRoute(IN_DATABASE)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <DecoratorsContent />
    </QueryClientProvider>
  )

  expect(await screen.findByText("Willy Callahan")).toBeInTheDocument()
  expect(screen.getByText("Sarah Perez")).toBeInTheDocument()
  expect(screen.getByText("SP")).toBeInTheDocument()
  await waitFor(() =>
    expect(document.querySelectorAll("#decorateurs img")).toHaveLength(1)
  )
})
