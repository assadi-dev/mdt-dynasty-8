import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DECORATOR } from "@/constants/decorator"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { BadRequest } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import { ChangeDecoratorPhotoForm } from "../components/form/change-decorator-photo-form"
import {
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

// jsdom n'a ni canevas ni mesure d'élément : le recadrage est simulé, il expose les mêmes méthodes.
const cropperApi = vi.hoisted(() => ({
  rotateImage: vi.fn(),
  zoomImage: vi.fn(),
  reset: vi.fn(),
  getCanvas: vi.fn(),
}))
vi.mock("react-advanced-cropper/dist/style.css", () => ({}))
vi.mock("react-advanced-cropper", () => ({
  Cropper: forwardRef<typeof cropperApi, { src: string }>(function Stub(
    { src },
    ref
  ) {
    useImperativeHandle(ref, () => cropperApi)
    return <div data-testid="cropper" data-src={src} />
  }),
  CropperPreview: forwardRef<{ update: () => void }>(function Preview(_, ref) {
    useImperativeHandle(ref, () => ({ update: vi.fn() }))
    return <div data-testid="preview" />
  }),
}))

const updatePhoto = vi.mocked(updateDecoratorPhotoApi)
const upload = vi.mocked(uploadDecoratorPhotoApi)

const WITH_PHOTO: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "",
  email: "",
  experience: "",
  averageCreationTime: "",
  decorationType: "",
  photoId: "media-1",
  photoUrl: "/api/v1/media?key=photos/decorators/1.jpg",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}
const WITHOUT_PHOTO: Decorator = {
  ...WITH_PHOTO,
  photoId: null,
  photoUrl: null,
}

function renderForm(decorator: Decorator) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ChangeDecoratorPhotoForm decorator={decorator} onSuccess={onSuccess} />
    </QueryClientProvider>
  )
  return { onSuccess, invalidate }
}

const button = (name: string) => screen.getByRole("button", { name })
// Le fichier passe par Uppy (porte d'entrée de la zone), qui répond après coup : on attend le recadrage, ou, si
// le fichier est refusé, l'alerte qui dit pourquoi.
// Large : le premier passage par Uppy est lent quand toute la suite de tests tourne en parallèle.
const INTAKE_TIMEOUT = 5000

async function waitForIntake() {
  await waitFor(
    () =>
      expect(
        screen.queryByTestId("cropper") ?? screen.queryByRole("alert")
      ).not.toBeNull(),
    { timeout: INTAKE_TIMEOUT }
  )
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const choosePhoto = async (name = "nouvelle.png", type = "image/png") => {
  fireEvent.change(fileInput(), {
    target: { files: [new File(["x"], name, { type })] },
  })
  await waitForIntake()
}
const croppedBlob = () =>
  cropperApi.getCanvas.mockReturnValue({
    toBlob: (callback: (blob: Blob) => void) =>
      callback(new Blob(["jpeg"], { type: "image/jpeg" })),
  })

let counter = 0
beforeEach(() => {
  vi.resetAllMocks()
  counter = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:photo-${++counter}`),
      revokeObjectURL: vi.fn(),
    })
  )
})

describe("ChangeDecoratorPhotoForm", () => {
  test("montre le dépôt et la photo actuelle ; « Enregistrer la photo » attend une photo choisie", () => {
    renderForm(WITH_PHOTO)

    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
    expect(screen.getByText(DECORATOR.form.photo.current)).toBeInTheDocument()
    expect(
      screen.getByRole("img", { name: "Rose De Bellombre" })
    ).toHaveAttribute("src", WITH_PHOTO.photoUrl)
    expect(button(DECORATOR.photoModal.submit)).toBeDisabled()
  })

  test("sans photo : les initiales, et rien à retirer", () => {
    renderForm(WITHOUT_PHOTO)

    expect(screen.getByText("RD")).toBeInTheDocument()
    expect(
      screen.getByText(DECORATOR.form.photo.emptyTitle)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: PHOTO_CROPPER.remove })
    ).not.toBeInTheDocument()
  })

  test("choisir une photo ouvre le recadrage avec son aperçu et active l'enregistrement", async () => {
    renderForm(WITH_PHOTO)
    await choosePhoto()

    expect(screen.getByTestId("cropper")).toHaveAttribute(
      "data-src",
      "blob:photo-1"
    )
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    expect(button(DECORATOR.photoModal.submit)).toBeEnabled()
    // Une photo choisie : le retrait de l'actuelle n'est plus proposé, « Retirer la photo » défait le choix.
    expect(
      screen.getAllByRole("button", { name: PHOTO_CROPPER.remove })
    ).toHaveLength(1)
  })

  test("enregistrer envoie la photo recadrée, la rattache, recharge la liste et la fiche, et ferme la fenêtre", async () => {
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockResolvedValue({ ...WITH_PHOTO, photoId: "media-2" })
    const { onSuccess, invalidate } = renderForm(WITH_PHOTO)
    await choosePhoto("nouvelle.png")
    croppedBlob()
    fireEvent.click(button(DECORATOR.photoModal.submit))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(upload.mock.calls[0][0]).toMatchObject({
      name: "nouvelle.jpg",
      type: "image/jpeg",
    })
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: "media-2" })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: DECORATORS.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.detail("d1"),
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.updatePhoto,
    })
  })

  test("« Retirer la photo » supprime l'actuelle, sans rien envoyer au stockage", async () => {
    updatePhoto.mockResolvedValue(WITHOUT_PHOTO)
    const { onSuccess } = renderForm(WITH_PHOTO)
    fireEvent.click(button(PHOTO_CROPPER.remove))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: null })
  })

  test("un envoi refusé : l'alerte dit pourquoi, la fenêtre reste ouverte et la photo choisie aussi", async () => {
    upload.mockRejectedValue(new BadRequest("Le fichier dépasse 5 Mo."))
    const { onSuccess } = renderForm(WITH_PHOTO)
    await choosePhoto()
    croppedBlob()
    fireEvent.click(button(DECORATOR.photoModal.submit))

    expect(
      await screen.findByText("Le fichier dépasse 5 Mo.")
    ).toBeInTheDocument()
    expect(updatePhoto).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(screen.getByTestId("cropper")).toBeInTheDocument()
    expect(button(DECORATOR.photoModal.submit)).toBeEnabled()
  })

  test("un recadrage qui échoue : message sous le champ, rien n'est envoyé", async () => {
    const { onSuccess } = renderForm(WITH_PHOTO)
    await choosePhoto()
    cropperApi.getCanvas.mockReturnValue(null)
    fireEvent.click(button(DECORATOR.photoModal.submit))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      PHOTO_CROPPER.error.crop
    )
    expect(upload).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
