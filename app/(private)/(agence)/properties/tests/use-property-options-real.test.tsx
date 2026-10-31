import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { listPropertyCategoriesSchema } from "@/features/property-categories/dto/schema"
import { listPropertyTypesSchema } from "@/features/property-types/dto/schema"

import { usePropertyOptions } from "../hooks/use-property-options"

// La voie réseau des listes « Type de propriété » et « Catégorie » : le drapeau des listes est coupé, le
// serveur est un faux `fetch` qui répond comme les routes (`GET /api/v1/property-types`, `…-categories`).
vi.mock("../mocks/property-options.mock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../mocks/property-options.mock")>()),
  USE_PROPERTY_OPTIONS_MOCK: false,
}))

const ISO = "2026-10-20T10:00:00.000Z"

const typeRow = (id: string, name: string, position: number) => ({
  id,
  name,
  position,
  isVisible: true,
  createdAt: ISO,
  updatedAt: ISO,
})
const categoryRow = (id: string, name: string) => ({
  id,
  name,
  createdAt: ISO,
  updatedAt: ISO,
})
const page = <T,>(items: T[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 100,
  pageCount: items.length === 0 ? 0 : 1,
})
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

type Handlers = {
  types: () => Response
  categories: () => Response
}

function stubServer(handlers: Handlers) {
  const requested: string[] = []
  const fetchMock = vi.fn(async (input: string | URL) => {
    const url = String(input)
    requested.push(url)
    return url.startsWith("/api/v1/property-types")
      ? handlers.types()
      : handlers.categories()
  })
  vi.stubGlobal("fetch", fetchMock)
  return { requested, fetchMock }
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => usePropertyOptions(), { wrapper })
}

beforeEach(() => vi.restoreAllMocks())
afterEach(() => vi.unstubAllGlobals())

describe("usePropertyOptions : les vraies listes de la base", () => {
  test("les choix viennent des routes, dans l'ordre rendu par le serveur", async () => {
    stubServer({
      types: () =>
        json(
          page([typeRow("t-2", "Garage", 2), typeRow("t-1", "Appartement", 1)])
        ),
      categories: () => json(page([categoryRow("c-1", "Résidentiel")])),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(result.current.typeOptions).toEqual([
      { value: "t-2", label: "Garage" },
      { value: "t-1", label: "Appartement" },
    ])
    expect(result.current.categoryOptions).toEqual([
      { value: "c-1", label: "Résidentiel" },
    ])
    expect(result.current.isError).toBe(false)
  })

  test("les requêtes visent les routes des listes, avec un tri et une taille que les schémas du serveur acceptent", async () => {
    const { requested } = stubServer({
      types: () => json(page([typeRow("t-1", "Appartement", 1)])),
      categories: () => json(page([categoryRow("c-1", "Résidentiel")])),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isPending).toBe(false))

    const query = (prefix: string) => {
      const url = requested.find((u) => u.startsWith(prefix))
      expect(url).toBeDefined()
      return Object.fromEntries(new URL(url!, "http://localhost").searchParams)
    }

    // Les types dans leur ordre d'affichage, les catégories de A à Z, une page de 100 au plus.
    const types = listPropertyTypesSchema.safeParse(
      query("/api/v1/property-types")
    )
    expect(types.success).toBe(true)
    expect(types.data).toMatchObject({
      orderBy: "position",
      orderDirection: "asc",
      pageSize: 100,
    })
    const categories = listPropertyCategoriesSchema.safeParse(
      query("/api/v1/property-categories")
    )
    expect(categories.success).toBe(true)
    expect(categories.data).toMatchObject({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: 100,
    })
  })

  test("des listes vides (rien en base) ne sont pas une erreur : aucun choix", async () => {
    stubServer({
      types: () => json(page([])),
      categories: () => json(page([])),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(result.current.typeOptions).toEqual([])
    expect(result.current.categoryOptions).toEqual([])
    expect(result.current.isError).toBe(false)
  })

  test("un refus d'accès (403) sur une liste : `isError`, et « Réessayer » ne relance que celle qui a échoué", async () => {
    let allowed = false
    const { requested } = stubServer({
      types: () => json(page([typeRow("t-1", "Appartement", 1)])),
      categories: () =>
        allowed
          ? json(page([categoryRow("c-1", "Résidentiel")]))
          : json(
              {
                message: "Permission manquante : property-category:read.",
                reason: "FORBIDDEN",
              },
              403
            ),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.typeOptions).toHaveLength(1)
    expect(result.current.categoryOptions).toEqual([])

    allowed = true
    result.current.refetch()
    await waitFor(() => expect(result.current.isError).toBe(false))

    expect(result.current.categoryOptions).toEqual([
      { value: "c-1", label: "Résidentiel" },
    ])
    const calls = (prefix: string) =>
      requested.filter((url) => url.startsWith(prefix)).length
    expect(calls("/api/v1/property-types")).toBe(1)
    expect(calls("/api/v1/property-categories")).toBe(2)
  })

  test("une panne serveur (500) est une erreur, pas des listes vides", async () => {
    stubServer({
      types: () => json({ message: "boom" }, 500),
      categories: () => json(page([categoryRow("c-1", "Résidentiel")])),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.typeOptions).toEqual([])
  })

  test("une réponse qui n'a pas la forme attendue est une erreur : on ne montre pas de choix douteux", async () => {
    stubServer({
      types: () => json({ items: [{ id: "t-1" }] }),
      categories: () => json(page([])),
    })

    const { result } = setup()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.typeOptions).toEqual([])
  })
})
