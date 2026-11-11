import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  updateProfilePhotoApi,
  uploadProfilePhotoApi,
} from "@/app/(private)/profil/services/profile-photo.api"
import { TEAM_MEMBERS } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.queries"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { Forbidden } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { useEmployeeRowActions } from "../hooks/use-employee-row-actions"
import { EMPLOYEES } from "../services/employees.queries"
import type { EmployeeAbilities } from "../types/employee"

const router = vi.hoisted(() => ({ refresh: vi.fn() }))

// `ModalProvider` ferme la fenêtre quand la route change : il lit `usePathname`.
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/employees",
}))
// La fenêtre est celle de « Mon profil » : même envoi (`photos/employees/`), même route.
vi.mock("@/app/(private)/profil/services/profile-photo.api", () => ({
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

// Un rôle qui a `employee:update-photo` (ou `employee:*`), ou le rôle système.
const ABILITIES: EmployeeAbilities = {
  canCreate: false,
  canUpdate: false,
  canChangeRole: false,
  canSuspend: false,
  canLift: false,
  canDelete: false,
  canAssignZone: false,
  canChangePhoto: true,
}

const WESTON: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zones: [],
  photoId: "media-old",
  photoUrl: "https://stockage.test/photos/employees/1.jpg?signature=abc",
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function Harness({ employee }: { employee: Employee }) {
  const actions = useEmployeeRowActions({ abilities: ABILITIES })
  return <button onClick={() => actions.changePhoto(employee)}>open</button>
}

function renderHarness(employee: Employee = WESTON) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness employee={employee} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { invalidate }
}

const openDialog = async () => {
  fireEvent.click(screen.getByText("open"))
  return screen.findByRole("dialog", { name: EMPLOYEE.photoModal.titleRow })
}
const button = (name: string) => screen.getByRole("button", { name })
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
// Le fichier passe par Uppy, qui répond après coup : on attend le recadrage (délai large sous charge).
const choosePhoto = async (name = "nouvelle.png") => {
  fireEvent.change(fileInput(), {
    target: { files: [new File(["x"], name, { type: "image/png" })] },
  })
  await waitFor(
    () =>
      expect(
        screen.queryByTestId("cropper") ?? screen.queryByRole("alert")
      ).not.toBeNull(),
    { timeout: 5000 }
  )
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

describe("« Changer la photo » depuis le menu d'une ligne", () => {
  test("la fenêtre porte le nom de l'employé de la ligne, et propose la photo actuelle à retirer", async () => {
    renderHarness()
    const dialog = await openDialog()

    // « Changer la photo », pas « Changer ma photo » : ce n'est pas forcément la photo de celui qui la change.
    expect(dialog).toHaveTextContent("Dominic Weston")
    expect(dialog).not.toHaveTextContent(EMPLOYEE.photoModal.title)
    expect(within(dialog).getByText(PHOTO_CROPPER.dropzone.title)).toBeVisible()
    expect(
      within(dialog).getByRole("button", { name: PHOTO_CROPPER.remove })
    ).toBeInTheDocument()
    expect(button(EMPLOYEE.photoModal.submit)).toBeDisabled()
  })

  test("le recadrage est carré, en 1:1 : comme la photo de « Mon profil »", async () => {
    renderHarness()
    await openDialog()
    await choosePhoto()

    expect(screen.getByTestId("cropper")).toHaveAttribute("data-ratio", "1")
    expect(screen.getByText(PHOTO_CROPPER.ratioSquare)).toBeInTheDocument()
  })

  test("enregistrer remplace la photo de la fiche de la ligne (pas celle de qui la change), recharge la liste et ferme la fenêtre", async () => {
    upload.mockResolvedValue({ id: "media-new" })
    updatePhoto.mockResolvedValue({ ...WESTON, photoId: "media-new" })
    const { invalidate } = renderHarness()
    await openDialog()
    await choosePhoto("profil.png")
    croppedBlob()
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(upload.mock.calls[0][0]).toMatchObject({
      name: "profil.jpg",
      type: "image/jpeg",
    })
    // La fiche de la ligne (e1), pas celle de qui l'enregistre : l'ancienne photo est supprimée par le service.
    expect(updatePhoto).toHaveBeenCalledWith("e1", { photoId: "media-new" })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: TEAM_MEMBERS.collection,
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.updatePhoto,
    })
  })

  test("« Retirer la photo » ne téléverse rien et détache la photo de la fiche", async () => {
    updatePhoto.mockResolvedValue({ ...WESTON, photoId: null })
    renderHarness()
    const dialog = await openDialog()
    fireEvent.click(
      within(dialog).getByRole("button", { name: PHOTO_CROPPER.remove })
    )

    await waitFor(() =>
      expect(updatePhoto).toHaveBeenCalledWith("e1", { photoId: null })
    )
    expect(upload).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.removePhoto,
    })
  })

  test("sans photo : les initiales, rien à retirer", async () => {
    renderHarness({ ...WESTON, photoId: null, photoUrl: null })
    const dialog = await openDialog()

    expect(within(dialog).getAllByText("DW").length).toBeGreaterThan(0)
    expect(
      within(dialog).queryByRole("button", { name: PHOTO_CROPPER.remove })
    ).not.toBeInTheDocument()
  })

  test("un refus de l'API (403) : le message s'affiche, la fenêtre reste ouverte", async () => {
    upload.mockResolvedValue({ id: "media-new" })
    updatePhoto.mockRejectedValue(
      new Forbidden("Vous ne gérez que les membres de rang inférieur au vôtre.")
    )
    renderHarness()
    await openDialog()
    await choosePhoto()
    croppedBlob()
    fireEvent.click(button(EMPLOYEE.photoModal.submit))

    expect(
      await screen.findByText(
        "Vous ne gérez que les membres de rang inférieur au vôtre."
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledWith(
      expect.objectContaining({ title: EMPLOYEE.error.updatePhoto })
    )
  })
})
