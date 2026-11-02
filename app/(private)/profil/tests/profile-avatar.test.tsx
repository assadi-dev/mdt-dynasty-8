import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"

import { ProfileCard } from "../components/profile-card"

// `ModalProvider` ferme la fenêtre quand la route change : il lit `usePathname`.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/profil",
}))
// Le bouton « Se déconnecter » de la carte lit la route et la session : hors sujet ici.
vi.mock("@/components/shared/Auth/sign-out-button", () => ({
  SignOutButton: () => null,
}))
vi.mock("../services/profile-photo.api", () => ({
  uploadProfilePhotoApi: vi.fn(),
  updateProfilePhotoApi: vi.fn(),
}))
vi.mock("react-advanced-cropper/dist/style.css", () => ({}))
vi.mock("react-advanced-cropper", () => ({
  Cropper: () => <div data-testid="cropper" />,
  CropperPreview: () => <div data-testid="preview" />,
}))

const PHOTO_URL = "https://s3.test/photos/employees/1.jpg"

function renderCard(props: {
  employeeId: string | null
  photoUrl: string | null
}) {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
      <ModalProvider>
        <ProfileCard
          name="Dominic Weston"
          roleName="Agent"
          memberSinceLabel="14 mars 2025"
          tiles={[]}
          {...props}
        />
      </ModalProvider>
    </QueryClientProvider>
  )
}

const openButton = () =>
  screen.queryByRole("button", { name: EMPLOYEE.photoModal.open })

beforeEach(() => {
  vi.resetAllMocks()
})

describe("médaillon de la carte de « Mon profil »", () => {
  test("sans photo : les initiales, et un bouton appareil photo pour en poser une", () => {
    renderCard({ employeeId: "employee-1", photoUrl: null })

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(openButton()).toBeInTheDocument()
  })

  test("le bouton ouvre la fenêtre « Changer ma photo », recadrage 1:1 à la clé, rien n'est envoyé avant l'enregistrement", async () => {
    renderCard({ employeeId: "employee-1", photoUrl: PHOTO_URL })
    fireEvent.click(openButton()!)

    const dialog = await screen.findByRole("dialog")
    expect(dialog).toHaveTextContent(EMPLOYEE.photoModal.title)
    expect(dialog).toHaveTextContent(EMPLOYEE.photoModal.description)
    // La photo actuelle est montrée, la zone de dépôt est là, rien n'est enregistré.
    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
    expect(screen.getByText(EMPLOYEE.photoModal.current)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: EMPLOYEE.photoModal.submit })
    ).toBeDisabled()
  })

  test("un clic à côté ne ferme pas la fenêtre : un recadrage en cours serait perdu", async () => {
    renderCard({ employeeId: "employee-1", photoUrl: null })
    fireEvent.click(openButton()!)
    await screen.findByRole("dialog")

    fireEvent.pointerDown(document.body)
    fireEvent.click(document.body)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  test("une fiche absente (donnée anormale) : rien à changer, pas de bouton", () => {
    renderCard({ employeeId: null, photoUrl: null })

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(openButton()).not.toBeInTheDocument()
  })
})
