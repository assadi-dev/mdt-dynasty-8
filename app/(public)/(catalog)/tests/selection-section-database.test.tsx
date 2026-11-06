import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import type { FeaturedProperties } from "@/features/featured-properties/dto/schema"
import { FeaturedPropertiesServicesImpl } from "@/features/featured-properties/services"
import { getQueryClient } from "@/lib/query-client"

import { SelectionContent } from "../components/selection/selection-content"
import { SelectionSection } from "../components/selection/selection-section"
import { FeaturedPropertiesMock } from "../mocks/featured-properties.mock"
import { fetchFeaturedPropertiesApi } from "../services/featured-properties.api"

// Le chemin **réel** de la section « Nos Biens d'Exception » : les biens publiés par le back-office, lus en base par le
// service public côté serveur, par la route côté navigateur. Le drapeau de mock n'est pas posé ici.
vi.mock("@/features/featured-properties/services", () => ({
  FeaturedPropertiesServicesImpl: { collections: vi.fn() },
}))

const collections = vi.mocked(FeaturedPropertiesServicesImpl.collections)

// Un bien sans adresse : `properties.address` est facultatif, la section ne doit pas casser.
const IN_DATABASE: FeaturedProperties = [
  {
    id: "villa",
    name: "Villa en base",
    tagline: "Accroche.",
    address: null,
    isFurnished: false,
    chestType: "none",
    chestCapacity: 0,
    coverUrl: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
  },
]

beforeEach(() => {
  vi.resetAllMocks()
  getQueryClient().clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test("côté serveur, la section précharge les biens par le service, pas par le mock", async () => {
  const mock = vi.spyOn(FeaturedPropertiesMock, "collections")
  collections.mockResolvedValue(IN_DATABASE)

  await SelectionSection()

  expect(collections).toHaveBeenCalledTimes(1)
  expect(mock).not.toHaveBeenCalled()
  expect(
    getQueryClient().getQueryData(["featured-properties", "collection"])
  ).toEqual(IN_DATABASE)
})

test("côté navigateur, la section lit la route et valide un bien sans adresse", async () => {
  const fetchMock = vi.fn(async () => Response.json(IN_DATABASE))
  vi.stubGlobal("fetch", fetchMock)

  expect(await fetchFeaturedPropertiesApi()).toEqual(IN_DATABASE)
  expect(fetchMock).toHaveBeenCalledWith("/api/v1/featured-properties", {
    signal: undefined,
  })
})

test("rien de publié : la section disparaît", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([]))
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <SelectionContent />
    </QueryClientProvider>
  )

  await waitFor(() => expect(container).toBeEmptyDOMElement())
  expect(screen.queryByRole("heading", { level: 2 })).toBeNull()
})
