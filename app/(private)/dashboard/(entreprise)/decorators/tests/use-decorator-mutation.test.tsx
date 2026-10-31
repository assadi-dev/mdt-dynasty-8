import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DECORATOR } from "@/constants/decorator"
import { Forbidden } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import { useDecoratorMutation } from "../hooks/use-decorator-mutation"
import {
  createDecoratorApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
} from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

vi.mock("../services/decorators.api", () => ({
  createDecoratorApi: vi.fn(),
  updateDecoratorApi: vi.fn(),
  updateDecoratorPhotoApi: vi.fn(),
  removeDecoratorApi: vi.fn(),
  removeDecoratorsApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const create = vi.mocked(createDecoratorApi)
const update = vi.mocked(updateDecoratorApi)
const updatePhoto = vi.mocked(updateDecoratorPhotoApi)

const DECORATOR_ROW: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "",
  email: "",
  experience: "",
  averageCreationTime: "",
  decorationType: "",
  photoId: null,
  photoUrl: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useDecoratorMutation(), { wrapper })
  return { result, invalidate }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("create", () => {
  test("envoie le décorateur, recharge la liste et notifie", async () => {
    create.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.create.mutateAsync({
      firstName: "Rose",
      lastName: "De Bellombre",
    })

    expect(create).toHaveBeenCalledWith({
      firstName: "Rose",
      lastName: "De Bellombre",
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.create,
    })
  })

  test("un refus : toast d'erreur avec le message, rien à recharger", async () => {
    create.mockRejectedValue(new Forbidden("Permission manquante."))
    const { result, invalidate } = setup()

    await result.current.create
      .mutateAsync({ firstName: "Rose", lastName: "X" })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.create,
        description: "Permission manquante.",
      })
    )
    expect(invalidate).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("envoie les champs modifiés, recharge la liste et la fiche, notifie", async () => {
    update.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.update.mutateAsync({
      id: "d1",
      fields: { experience: "Expert" },
    })

    expect(update).toHaveBeenCalledWith("d1", { experience: "Expert" })
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: DECORATORS.collection,
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: DECORATORS.detail("d1"),
      })
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.update,
    })
  })

  test("un échec recharge aussi la liste et la fiche (rien d'obsolète à l'écran) et notifie", async () => {
    update.mockRejectedValue(new Forbidden("Permission manquante."))
    const { result, invalidate } = setup()

    await result.current.update
      .mutateAsync({ id: "d1", fields: { phone: "1" } })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.update,
        description: "Permission manquante.",
      })
    )
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: DECORATORS.detail("d1"),
      })
    )
  })
})

describe("updatePhoto", () => {
  test("pose la photo, recharge la liste et la fiche, notifie", async () => {
    updatePhoto.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.updatePhoto.mutateAsync({
      id: "d1",
      dto: { photoId: "media-1" },
    })

    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: "media-1" })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.detail("d1"),
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.updatePhoto,
    })
  })

  test("un refus : toast d'erreur, rien à recharger", async () => {
    updatePhoto.mockRejectedValue(new Forbidden("Permission manquante."))
    const { result, invalidate } = setup()

    await result.current.updatePhoto
      .mutateAsync({ id: "d1", dto: { photoId: null } })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.updatePhoto,
        description: "Permission manquante.",
      })
    )
    expect(invalidate).not.toHaveBeenCalled()
  })
})
