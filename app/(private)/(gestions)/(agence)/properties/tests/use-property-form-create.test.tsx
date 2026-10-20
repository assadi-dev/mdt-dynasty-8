import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { PROPERTY } from "@/constants/property"
import {
  createPropertySchema,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"
import { toast } from "@/lib/toaster"

import { usePropertyForm } from "../hooks/use-property-form"
import { PropertiesMock } from "../mocks/properties.mock"
import {
  createPropertyApi,
  updatePropertyApi,
  uploadPhotosApi,
} from "../services/properties.api"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock("../services/properties.api", () => ({
  createPropertyApi: vi.fn(),
  updatePropertyApi: vi.fn(),
  removePropertyApi: vi.fn(),
  uploadPhotosApi: vi.fn(),
}))

const create = vi.mocked(createPropertyApi)
const update = vi.mocked(updatePropertyApi)
const upload = vi.mocked(uploadPhotosApi)

const photo = (id: string) => ({
  id,
  name: `${id}.jpg`,
  url: `blob:http://localhost/${id}`,
})
const ok = (mediaId: string) => ({ ok: true as const, mediaId })

// Un bien complet et valide, tel que le formulaire le tient à la fin : deux photos locales.
const DTO: CreatePropertyDto = {
  name: "Studio Del Perro",
  typeId: "type-1",
  categoryId: "category-1",
  tagline: "Studio avec vue sur la plage",
  isFurnished: false,
  chestType: "none",
  chestCapacity: null,
  description: "",
  address: "4 Vespucci Boulevard, Del Perro",
  mapView: null,
  commercialMode: "both",
  rentalPrice: 1200,
  salePrice: 350000,
  isOnline: true,
  isAvailable: true,
  photos: [photo("local-1"), photo("local-2")],
}
const values = () => createPropertySchema.parse(DTO)

function setup(
  options: { property?: Parameters<typeof usePropertyForm>[0]["property"] } = {}
) {
  const onSuccess = vi.fn()
  const onSettled = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const view = renderHook(
    () => usePropertyForm({ property: options.property, onSuccess, onSettled }),
    { wrapper }
  )
  return { onSuccess, onSettled, ...view }
}

beforeEach(() => {
  vi.clearAllMocks()
  upload.mockResolvedValue([ok("media-1"), ok("media-2")])
  create.mockResolvedValue({} as never)
})

describe("ajout d'un bien : les photos partent d'abord, puis le bien est créé", () => {
  test("le bien est créé avec les ids des médias, dans l'ordre, sans l'aperçu local ; la fenêtre d'attente est libérée ensuite", async () => {
    const order: string[] = []
    upload.mockImplementation(async () => {
      order.push("upload")
      return [ok("media-1"), ok("media-2")]
    })
    create.mockImplementation(async () => {
      order.push("create")
      return {} as never
    })
    const { result, onSuccess, onSettled } = setup()

    await act(async () => {
      await result.current.save(values())
    })
    await vi.waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1))

    expect(order).toEqual(["upload", "create"])
    expect(upload).toHaveBeenCalledWith(DTO.photos)
    const [sent] = create.mock.calls[0]
    expect(sent.photos).toEqual([
      { id: "media-1", name: "local-1.jpg" },
      { id: "media-2", name: "local-2.jpg" },
    ])
    expect(sent).toMatchObject({ name: "Studio Del Perro", rentalPrice: 1200 })
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  test("`isPending` est vrai pendant l'envoi des photos, avant même que la création ne parte", async () => {
    let finish: (
      value: Awaited<ReturnType<typeof uploadPhotosApi>>
    ) => void = () => {}
    upload.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { result } = setup()
    expect(result.current.isPending).toBe(false)

    let saving!: Promise<void>
    act(() => {
      saving = result.current.save(values())
    })
    expect(result.current.isPending).toBe(true)
    expect(create).not.toHaveBeenCalled()

    await act(async () => {
      finish([ok("media-1"), ok("media-2")])
      await saving
    })
    await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(1))
  })

  test("des photos refusées : le bien n'est pas créé, le toast dit combien et pourquoi, la fenêtre est libérée", async () => {
    upload.mockResolvedValue([
      ok("media-1"),
      { ok: false, reason: "Format non accepté." },
    ])
    const { result, onSuccess, onSettled } = setup()

    await act(async () => {
      await result.current.save(values())
    })

    expect(create).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith({
      title: PROPERTY.photosUpload.title,
      description: `${PROPERTY.photosUpload.failed(1, 2)} Format non accepté.`,
    })
    expect(onSettled).toHaveBeenCalledTimes(1)
    expect(result.current.isPending).toBe(false)
  })

  test("le nouvel essai après un refus ne renvoie que la photo refusée, puis crée le bien avec tous les ids", async () => {
    upload.mockResolvedValueOnce([
      ok("media-1"),
      { ok: false, reason: "Panne." },
    ])
    const { result } = setup()
    await act(async () => {
      await result.current.save(values())
    })

    upload.mockResolvedValueOnce([ok("media-2")])
    await act(async () => {
      await result.current.save(values())
    })
    await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(1))

    expect(upload).toHaveBeenLastCalledWith([DTO.photos[1]])
    expect(create.mock.calls[0][0].photos.map((p) => p.id)).toEqual([
      "media-1",
      "media-2",
    ])
  })

  test("la création refusée après l'envoi : toast d'erreur de la mutation, et le nouvel essai ne renvoie aucune photo", async () => {
    create.mockRejectedValueOnce(new Error("panne"))
    const { result, onSuccess, onSettled } = setup()
    await act(async () => {
      await result.current.save(values())
    })
    await vi.waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1))
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith(
      expect.objectContaining({ title: PROPERTY.error.create })
    )

    await act(async () => {
      await result.current.save(values())
    })
    await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(2))

    // Les photos étaient déjà parties : un seul envoi pour les deux essais, les mêmes ids.
    expect(upload).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[1][0].photos.map((p) => p.id)).toEqual([
      "media-1",
      "media-2",
    ])
  })
})

describe("modification d'un bien", () => {
  test("aucune photo n'est envoyée : elle ne touche pas aux photos", async () => {
    PropertiesMock.reset()
    const property = await PropertiesMock.get("mock-property-001")
    update.mockResolvedValue(property)
    const { result, onSuccess, onSettled } = setup({ property })

    await act(async () => {
      await result.current.save(
        createPropertySchema.parse({ ...DTO, photos: property.photos })
      )
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(upload).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(1)
    expect(update.mock.calls[0][0].id).toBe(property.id)
    // Pas de fenêtre d'attente à libérer pour une modification.
    expect(onSettled).not.toHaveBeenCalled()
  })
})
