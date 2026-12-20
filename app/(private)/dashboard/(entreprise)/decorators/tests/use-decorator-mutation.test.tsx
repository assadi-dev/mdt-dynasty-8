import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DECORATOR } from "@/constants/decorator"
import { BadRequest, Forbidden } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import { useDecoratorMutation } from "../hooks/use-decorator-mutation"
import {
  createDecoratorApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
  uploadDecoratorPhotoApi,
} from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

vi.mock("../services/decorators.api", () => ({
  createDecoratorApi: vi.fn(),
  updateDecoratorApi: vi.fn(),
  updateDecoratorPhotoApi: vi.fn(),
  uploadDecoratorPhotoApi: vi.fn(),
  removeDecoratorApi: vi.fn(),
  removeDecoratorsApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const create = vi.mocked(createDecoratorApi)
const update = vi.mocked(updateDecoratorApi)
const updatePhoto = vi.mocked(updateDecoratorPhotoApi)
const upload = vi.mocked(uploadDecoratorPhotoApi)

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
  worksCount: 0,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

const PORTRAIT = new File(["jpeg"], "portrait.jpg", { type: "image/jpeg" })
const FIELDS = { firstName: "Rose", lastName: "De Bellombre" }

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
  test("sans photo : la fiche part avec `photoId: null`, la liste se recharge, un toast", async () => {
    create.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.create.mutateAsync({ fields: FIELDS })

    expect(upload).not.toHaveBeenCalled()
    expect(create).toHaveBeenCalledWith({ ...FIELDS, photoId: null })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.create,
    })
  })

  test("avec une photo : elle est envoyée d'abord, la fiche est créée avec son média, en une requête", async () => {
    upload.mockResolvedValue({ id: "media-1" })
    create.mockResolvedValue({ ...DECORATOR_ROW, photoId: "media-1" })
    const { result } = setup()

    await result.current.create.mutateAsync({ fields: FIELDS, photo: PORTRAIT })

    expect(upload).toHaveBeenCalledWith(PORTRAIT)
    expect(create).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledWith({ ...FIELDS, photoId: "media-1" })
    expect(upload.mock.invocationCallOrder[0]).toBeLessThan(
      create.mock.invocationCallOrder[0]
    )
  })

  test("un envoi de photo refusé : rien n'est créé, toast d'erreur avec la raison, rien à recharger", async () => {
    upload.mockRejectedValue(new BadRequest("Le fichier dépasse 5 Mo."))
    const { result, invalidate } = setup()

    await result.current.create
      .mutateAsync({ fields: FIELDS, photo: PORTRAIT })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.create,
        description: "Le fichier dépasse 5 Mo.",
      })
    )
    expect(create).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("un refus de la création : toast d'erreur avec le message, rien à recharger", async () => {
    create.mockRejectedValue(new Forbidden("Permission manquante."))
    const { result, invalidate } = setup()

    await result.current.create
      .mutateAsync({ fields: FIELDS })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.create,
        description: "Permission manquante.",
      })
    )
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("les champs seuls : une requête, la liste et la fiche se rechargent, un toast", async () => {
    update.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.update.mutateAsync({
      id: "d1",
      fields: { experience: "Expert" },
    })

    expect(update).toHaveBeenCalledWith("d1", { experience: "Expert" })
    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).not.toHaveBeenCalled()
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

  test("les champs puis une nouvelle photo : fiche, envoi, rattachement, dans cet ordre, un seul toast", async () => {
    update.mockResolvedValue(DECORATOR_ROW)
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockResolvedValue({ ...DECORATOR_ROW, photoId: "media-2" })
    const { result } = setup()

    await result.current.update.mutateAsync({
      id: "d1",
      fields: { phone: "555-1234" },
      photo: PORTRAIT,
    })

    expect(update).toHaveBeenCalledWith("d1", { phone: "555-1234" })
    expect(upload).toHaveBeenCalledWith(PORTRAIT)
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: "media-2" })
    expect(update.mock.invocationCallOrder[0]).toBeLessThan(
      upload.mock.invocationCallOrder[0]
    )
    expect(upload.mock.invocationCallOrder[0]).toBeLessThan(
      updatePhoto.mock.invocationCallOrder[0]
    )
    expect(toast.success).toHaveBeenCalledTimes(1)
  })

  test("la photo seule : pas de requête sur la fiche", async () => {
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockResolvedValue(DECORATOR_ROW)
    const { result } = setup()

    await result.current.update.mutateAsync({ id: "d1", photo: PORTRAIT })

    expect(update).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: "media-2" })
  })

  test("`photo: null` retire la photo sans rien envoyer au stockage", async () => {
    updatePhoto.mockResolvedValue(DECORATOR_ROW)
    const { result } = setup()

    await result.current.update.mutateAsync({ id: "d1", photo: null })

    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: null })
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
  test("envoie le fichier, rattache le média, recharge la liste et la fiche, notifie", async () => {
    upload.mockResolvedValue({ id: "media-1" })
    updatePhoto.mockResolvedValue(DECORATOR_ROW)
    const { result, invalidate } = setup()

    await result.current.updatePhoto.mutateAsync({
      id: "d1",
      photo: PORTRAIT,
    })

    expect(upload).toHaveBeenCalledWith(PORTRAIT)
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

  test("retirer la photo : `photoId: null`, rien n'est envoyé", async () => {
    updatePhoto.mockResolvedValue(DECORATOR_ROW)
    const { result } = setup()

    await result.current.updatePhoto.mutateAsync({ id: "d1", photo: null })

    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: null })
  })

  test("un envoi refusé : la photo n'est pas rattachée, toast d'erreur, rien à recharger", async () => {
    upload.mockRejectedValue(new BadRequest("Format non accepté."))
    const { result, invalidate } = setup()

    await result.current.updatePhoto
      .mutateAsync({ id: "d1", photo: PORTRAIT })
      .catch(() => undefined)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.updatePhoto,
        description: "Format non accepté.",
      })
    )
    expect(updatePhoto).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })
})
