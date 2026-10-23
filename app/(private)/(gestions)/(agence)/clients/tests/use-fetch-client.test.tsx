import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"

import { useFetchClient } from "../hooks/use-fetch-client"
import { useFetchClientCollection } from "../hooks/use-fetch-client-collection"
import {
  fetchClientApi,
  fetchClientCollectionApi,
} from "../services/clients.api"
import { CLIENTS } from "../services/clients.queries"

vi.mock("../services/clients.api", () => ({
  fetchClientApi: vi.fn(),
  fetchClientCollectionApi: vi.fn(),
}))

const collectionApi = vi.mocked(fetchClientCollectionApi)
const itemApi = vi.mocked(fetchClientApi)

let queryClient: QueryClient

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

const page = { items: [], total: 0, page: 1, pageSize: 25, pageCount: 0 }

beforeEach(() => {
  vi.resetAllMocks()
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

describe("useFetchClientCollection", () => {
  test("lit la page avec la query et le signal d'annulation", async () => {
    collectionApi.mockResolvedValue(page)
    const query = { page: 2, search: "jean" }

    const { result } = renderHook(() => useFetchClientCollection(query), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(collectionApi).toHaveBeenCalledWith(query, expect.any(AbortSignal))
    expect(result.current.data).toEqual(page)
  })

  test("sans query : les valeurs par défaut de l'API", async () => {
    collectionApi.mockResolvedValue(page)
    const { result } = renderHook(() => useFetchClientCollection(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(collectionApi).toHaveBeenCalledWith({}, expect.any(AbortSignal))
  })

  test("range chaque page sous le préfixe de la collection, avec sa query", async () => {
    collectionApi.mockResolvedValue(page)
    const query = { page: 3 }
    renderHook(() => useFetchClientCollection(query), { wrapper })

    await waitFor(() =>
      expect(
        queryClient.getQueryData(CLIENTS.collectionPage(query))
      ).toBeDefined()
    )
    // Invalider le préfixe recharge toutes les pages.
    expect(
      queryClient.getQueryCache().findAll({ queryKey: CLIENTS.collection })
    ).toHaveLength(1)
  })

  test("garde les lignes de la page précédente pendant le chargement de la suivante", async () => {
    const first = { ...page, items: [{ id: "a" }] } as never
    collectionApi.mockResolvedValueOnce(first)
    const { result, rerender } = renderHook(
      ({ query }) => useFetchClientCollection(query),
      { wrapper, initialProps: { query: { page: 1 } } }
    )
    await waitFor(() => expect(result.current.data).toEqual(first))

    collectionApi.mockReturnValueOnce(new Promise(() => {}))
    rerender({ query: { page: 2 } })

    expect(result.current.data).toEqual(first)
    expect(result.current.isPlaceholderData).toBe(true)
  })

  test("une erreur de l'API passe la requête en erreur", async () => {
    collectionApi.mockRejectedValue(new NotFound("Introuvable."))
    const { result } = renderHook(() => useFetchClientCollection(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe("useFetchClient", () => {
  test("lit la fiche du client sous sa clé de détail", async () => {
    itemApi.mockResolvedValue({ id: "client-id" } as never)

    const { result } = renderHook(() => useFetchClient("client-id"), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(itemApi).toHaveBeenCalledWith("client-id", expect.any(AbortSignal))
    expect(queryClient.getQueryData(CLIENTS.detail("client-id"))).toEqual({
      id: "client-id",
    })
  })
})
