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
import { PROPERTIES } from "../services/properties.queries"
import {
  createPropertyApi,
  updatePropertyApi,
  uploadPhotosApi,
} from "../services/properties.api"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
// Mock partiel : les appels du formulaire sont simulés, les autres restent ceux du module (un nouvel appel API
// n'oblige pas à retoucher cette liste).
vi.mock("../services/properties.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/properties.api")>()),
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
  return { onSuccess, onSettled, client, ...view }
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

describe("modification d'un bien : mêmes photos, ou photos changées", () => {
  // Le bien du mock et ses photos (déjà enregistrées : l'id d'une photo est celui de son média).
  async function editSetup() {
    PropertiesMock.reset()
    const property = await PropertiesMock.get("mock-property-001")
    update.mockResolvedValue(property)
    const view = setup({ property })
    const stored = property.photos.map(({ id, name, url }) => ({
      id,
      name,
      url,
    }))
    return { property, stored, ...view }
  }
  const valuesWith = (photos: CreatePropertyDto["photos"]) =>
    createPropertySchema.parse({ ...DTO, photos })

  test("mêmes photos, rien à envoyer : la modification ne touche pas aux photos (la clé `photos` ne part pas)", async () => {
    const { property, stored, result, onSuccess, onSettled } = await editSetup()

    await act(async () => {
      await result.current.save(valuesWith(stored))
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(upload).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
    const [sent] = update.mock.calls[0]
    expect(sent.id).toBe(property.id)
    expect(sent).not.toHaveProperty("photos")
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  test("`stay` : la modification réussie n'appelle pas `onSuccess` ; le bien rendu remplace le cache et le formulaire repart de lui", async () => {
    const { property, stored, result, onSuccess, onSettled, client } =
      await editSetup()
    upload.mockResolvedValue([ok("media-new")])
    // Ce que l'API rend : la nouvelle photo est devenue celle du bien, en tête.
    const saved = {
      ...property,
      name: "Villa renommée",
      photos: [
        { id: "media-new", name: "local-1.jpg", position: 1 },
        ...property.photos,
      ],
    }
    update.mockResolvedValue(saved)

    await act(async () => {
      await result.current.save(valuesWith([photo("local-1"), ...stored]), {
        stay: true,
      })
    })
    await vi.waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1))

    expect(onSuccess).not.toHaveBeenCalled()
    expect(client.getQueryData(PROPERTIES.detail(property.id))).toEqual(saved)
    // Le formulaire repart du bien enregistré : plus de photo « locale », le nom du serveur.
    const formValues = result.current.form.getValues()
    expect(formValues.name).toBe("Villa renommée")
    expect(formValues.photos.map((p) => p.id)).toEqual([
      "media-new",
      ...stored.map((p) => p.id),
    ])
  })

  test("sans `stay`, l'enregistrement rend la main à la page (`onSuccess`) et ne touche ni au cache ni au formulaire", async () => {
    const { property, stored, result, onSuccess, client } = await editSetup()
    update.mockResolvedValue({ ...property, name: "Autre nom" })

    await act(async () => {
      await result.current.save(valuesWith(stored))
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(client.getQueryData(PROPERTIES.detail(property.id))).toBeUndefined()
    expect(result.current.form.getValues().name).toBe(property.name)
  })

  test("`hasLocalPhotos` : faux pour les photos du bien, vrai dès qu'une photo est nouvelle", async () => {
    const { stored, result } = await editSetup()
    expect(result.current.hasLocalPhotos(stored)).toBe(false)
    expect(result.current.hasLocalPhotos([...stored, photo("local-1")])).toBe(
      true
    )
  })

  test("une photo ajoutée : seule elle part, puis la liste entière est envoyée, dans l'ordre", async () => {
    const { stored, result, onSuccess } = await editSetup()
    upload.mockResolvedValue([ok("media-new")])

    await act(async () => {
      // La nouvelle photo passe en tête : elle devient la couverture.
      await result.current.save(valuesWith([photo("local-1"), ...stored]))
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(upload).toHaveBeenCalledWith([photo("local-1")])
    expect(update.mock.calls[0][0].photos?.map((p) => p.id)).toEqual([
      "media-new",
      ...stored.map((p) => p.id),
    ])
  })

  test("une photo retirée : la liste, sans elle, part ; rien n'est envoyé au stockage", async () => {
    const { stored, result, onSuccess } = await editSetup()
    // Le bien du mock a trois photos : on retire la deuxième.
    const [first, second, third] = stored

    await act(async () => {
      await result.current.save(valuesWith([first, third]))
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(upload).not.toHaveBeenCalled()
    expect(update.mock.calls[0][0].photos?.map((p) => p.id)).toEqual([
      first.id,
      third.id,
    ])
    expect(second.id).not.toBe(first.id)
  })

  test("des photos réordonnées : la liste part dans le nouvel ordre, la première est la couverture", async () => {
    const { stored, result, onSuccess } = await editSetup()
    const [first, second, third] = stored

    await act(async () => {
      await result.current.save(valuesWith([third, first, second]))
    })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(update.mock.calls[0][0].photos?.map((p) => p.id)).toEqual([
      third.id,
      first.id,
      second.id,
    ])
  })

  test("des photos refusées à la modification : le bien n'est pas modifié, le toast dit lesquelles, la fenêtre est libérée", async () => {
    const { stored, result, onSuccess, onSettled } = await editSetup()
    upload.mockResolvedValue([{ ok: false, reason: "Format non accepté." }])

    await act(async () => {
      await result.current.save(valuesWith([...stored, photo("local-1")]))
    })

    expect(update).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith({
      title: PROPERTY.photosUpload.title,
      description: `${PROPERTY.photosUpload.failed(1, 1)} Format non accepté.`,
    })
    expect(onSettled).toHaveBeenCalledTimes(1)
  })
})
