import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEES } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.queries"
import { TEAM_MEMBERS } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.queries"
import { EMPLOYEE } from "@/constants/employee"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { BadRequest, Forbidden } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { ChangeProfilePhotoForm } from "../components/form/change-profile-photo-form"
import {
  updateProfilePhotoApi,
  uploadProfilePhotoApi,
} from "../services/profile-photo.api"

const router = vi.hoisted(() => ({ refresh: vi.fn() }))

vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("../services/profile-photo.api", () => ({
  uploadProfilePhotoApi: vi.fn(),
  updateProfilePhotoApi: vi.fn(),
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
  Cropper: forwardRef<
    typeof cropperApi,
    { src: string; stencilProps: { aspectRatio: number } }
  >(function Stub({ src, stencilProps }, ref) {
    useImperativeHandle(ref, () => cropperApi)
    return (
      <div
        data-testid="cropper"
        data-src={src}
        data-ratio={stencilProps.aspectRatio}
      />
    )
  }),
  CropperPreview: forwardRef<{ update: () => void }>(function Preview(_, ref) {
    useImperativeHandle(ref, () => ({ update: vi.fn() }))
    return <div data-testid="preview" />
  }),
}))

const upload = vi.mocked(uploadProfilePhotoApi)
const updatePhoto = vi.mocked(updateProfilePhotoApi)

const NAME = "Dominic Weston"
const PHOTO_URL = "https://s3.test/photos/employees/1.jpg"
const EMPLOYEE_ROW = { id: "employee-1" } as Employee

function renderForm(photoUrl: string | null) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ChangeProfilePhotoForm
        employeeId="employee-1"
        name={NAME}
        photoUrl={photoUrl}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  )
  return { onSuccess, invalidate }
}

const button = (name: string) => screen.getByRole("button", { name })
// Le fichier passe par Uppy (porte d'entrée de la zone), qui répond après coup : on attend le recadrage, ou, si
// le fichier est refusé, l'alerte qui dit pourquoi. Large : le premier passage est lent quand toute la suite
// tourne en parallèle.
async function waitForIntake() {
  await waitFor(
    () =>
      expect(
        screen.queryByTestId("cropper") ?? screen.queryByRole("alert")
      ).not.toBeNull(),
    { timeout: 5000 }
  )
}
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const choosePhoto = async (name = "profil.png", type = "image/png") => {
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

describe("ChangeProfilePhotoForm", () => {
  test("montre le dépôt et la photo actuelle ; « Enregistrer la photo » attend une photo choisie", () => {
    renderForm(PHOTO_URL)

    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
    expect(screen.getByText(EMPLOYEE.photoModal.current)).toBeInTheDocument()
    expect(screen.getByRole("img", { name: NAME })).toHaveAttribute(
      "src",
      PHOTO_URL
    )
    expect(button(EMPLOYEE.photoModal.submit)).toBeDisabled()
  })

  test("sans photo : les initiales, et rien à retirer", () => {
    renderForm(null)

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(screen.getByText(EMPLOYEE.photoModal.empty)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: PHOTO_CROPPER.remove })
    ).not.toBeInTheDocument()
  })

  test("le recadrage est carré, en 1:1 (pas le 3:4 des décorateurs)", async () => {
    renderForm(PHOTO_URL)
    await choosePhoto()

    expect(screen.getByTestId("cropper")).toHaveAttribute("data-ratio", "1")
    expect(screen.getByTestId("cropper")).toHaveAttribute(
      "data-src",
      "blob:photo-1"
    )
    expect(screen.getByText(PHOTO_CROPPER.ratioSquare)).toBeInTheDocument()
    expect(screen.queryByText(PHOTO_CROPPER.ratio)).not.toBeInTheDocument()
    expect(button(EMPLOYEE.photoModal.submit)).toBeEnabled()
  })

  test("enregistrer envoie la photo recadrée, la rattache à la fiche, recharge les listes et la page, et ferme la fenêtre", async () => {
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockResolvedValue({ ...EMPLOYEE_ROW, photoId: "media-2" })
    const { onSuccess, invalidate } = renderForm(PHOTO_URL)
    await choosePhoto("profil.png")
    croppedBlob()
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(upload.mock.calls[0][0]).toMatchObject({
      name: "profil.jpg",
      type: "image/jpeg",
    })
    expect(updatePhoto).toHaveBeenCalledWith("employee-1", {
      photoId: "media-2",
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("employee-1"),
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: TEAM_MEMBERS.collection,
    })
    expect(router.refresh).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.updatePhoto,
    })
  })

  test("« Retirer la photo » supprime l'actuelle, sans rien envoyer au stockage", async () => {
    updatePhoto.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess } = renderForm(PHOTO_URL)
    fireEvent.click(button(PHOTO_CROPPER.remove))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("employee-1", { photoId: null })
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.removePhoto,
    })
  })

  test("un envoi refusé : l'alerte dit pourquoi, la fenêtre reste ouverte et la photo choisie aussi", async () => {
    upload.mockRejectedValue(new BadRequest("Le fichier dépasse 5 Mo."))
    const { onSuccess } = renderForm(PHOTO_URL)
    await choosePhoto()
    croppedBlob()
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    expect(
      await screen.findByText("Le fichier dépasse 5 Mo.")
    ).toBeInTheDocument()
    expect(updatePhoto).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(router.refresh).not.toHaveBeenCalled()
    expect(screen.getByTestId("cropper")).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledWith(
      expect.objectContaining({ title: EMPLOYEE.error.updatePhoto })
    )
  })

  test("l'API refuse la photo d'un autre employé (403) : le message du refus s'affiche, rien ne se ferme", async () => {
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockRejectedValue(
      new Forbidden(
        "Seul l'employé concerné ou un Admin peut changer cette photo."
      )
    )
    const { onSuccess } = renderForm(PHOTO_URL)
    await choosePhoto()
    croppedBlob()
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    expect(
      await screen.findByText(
        "Seul l'employé concerné ou un Admin peut changer cette photo."
      )
    ).toBeInTheDocument()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(router.refresh).not.toHaveBeenCalled()
  })

  test("un recadrage qui échoue : message sous le champ, rien n'est envoyé", async () => {
    const { onSuccess } = renderForm(PHOTO_URL)
    await choosePhoto()
    cropperApi.getCanvas.mockReturnValue(null)
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      PHOTO_CROPPER.error.crop
    )
    expect(upload).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
