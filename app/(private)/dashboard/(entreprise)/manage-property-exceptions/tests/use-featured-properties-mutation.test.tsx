import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { FEATURED_PROPERTY } from "@/constants/featured-property"
import { toast } from "@/lib/toaster"

import { useFeaturedPropertiesMutation } from "../hooks/use-featured-properties-mutation"
import { MANAGED_FEATURED_PROPERTIES } from "../services/featured-properties.queries"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const fetchMock = vi.fn()

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useFeaturedPropertiesMutation(), {
    wrapper,
  })
  return { queryClient, result }
}

beforeEach(() => vi.stubGlobal("fetch", fetchMock))
afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test("à la réussite, la liste enregistrée remplace la lecture et un toast le dit", async () => {
  const saved = [
    {
      id: "a",
      name: "Villa Aurore",
      tagline: "Accroche.",
      address: null,
      isFurnished: true,
      chestType: "chest",
      chestCapacity: 350,
      coverUrl: "/api/v1/media?key=a",
      isOnline: true,
      isAvailable: true,
    },
  ]
  fetchMock.mockResolvedValue(Response.json(saved))
  const { queryClient, result } = setup()

  act(() => result.current.publish.mutate({ propertyIds: ["a"] }))

  await waitFor(() => expect(result.current.publish.isSuccess).toBe(true))
  expect(
    queryClient.getQueryData(MANAGED_FEATURED_PROPERTIES.collection)
  ).toEqual(saved)
  expect(toast.success).toHaveBeenCalledWith({
    title: FEATURED_PROPERTY.success.publish,
  })
})

test("à l'échec, le toast porte le titre générique et le message du refus", async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      { message: "Un bien sans photo ne peut pas être ajouté." },
      { status: 400 }
    )
  )
  const { queryClient, result } = setup()

  act(() => result.current.publish.mutate({ propertyIds: ["a"] }))

  await waitFor(() => expect(result.current.publish.isError).toBe(true))
  expect(toast.error).toHaveBeenCalledWith({
    title: FEATURED_PROPERTY.error.publish,
    description: "Un bien sans photo ne peut pas être ajouté.",
  })
  expect(
    queryClient.getQueryData(MANAGED_FEATURED_PROPERTIES.collection)
  ).toBeUndefined()
})
