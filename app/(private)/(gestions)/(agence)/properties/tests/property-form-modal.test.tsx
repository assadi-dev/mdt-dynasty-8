import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import type { Property } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyFormModal } from "../components/modal/property-form-modal"
import { PropertiesMock } from "../mocks/properties.mock"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Opener({ property }: { property?: Property }) {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({
          components: <PropertyFormModal property={property} />,
          size: "lg",
          disablePointerDismissal: true,
        })
      }
    >
      Ouvrir
    </button>
  )
}

async function openModal(id?: string) {
  const property = id ? await PropertiesMock.get(id) : undefined
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ModalProvider>
        <Opener property={property} />
      </ModalProvider>
    </QueryClientProvider>
  )
  click(screen.getByRole("button", { name: "Ouvrir" }))
  return screen.findByRole("dialog")
}

beforeEach(() => {
  PropertiesMock.reset()
})

// Le même `PropertyForm` que l'éditeur de la page, posé dans la fenêtre unique de l'app.
describe("PropertyFormModal", () => {
  test("ajout : un médaillon d'icône, le titre de création et le formulaire vide", async () => {
    const dialog = await openModal()

    expect(
      within(dialog).getByRole("heading", { name: "Nouveau bien" })
    ).toBeInTheDocument()
    expect(
      dialog.querySelector('[data-slot="modal-icon-badge"]')
    ).not.toBeNull()
    expect(within(dialog).getByLabelText("Nom du bien")).toHaveValue("")
    expect(
      within(dialog).getByRole("button", { name: "Ajouter un bien" })
    ).toBeInTheDocument()
  })

  test("modification : le titre de modification et le formulaire du bien", async () => {
    const dialog = await openModal("mock-property-001")

    expect(
      within(dialog).getByRole("heading", { name: "Modifier le bien" })
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Nom du bien")).toHaveValue(
      "Loft Vinewood Hills"
    )
  })

  test("enregistrer la modification ferme la fenêtre", async () => {
    const dialog = await openModal("mock-property-001")
    await waitFor(() =>
      expect(
        within(dialog).getByRole("combobox", { name: "Type de bien" })
      ).toBeEnabled()
    )

    fireEvent.change(within(dialog).getByLabelText("Prix ($)"), {
      target: { value: "500000" },
    })
    fireEvent.submit(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    )

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect((await PropertiesMock.get("mock-property-001")).price).toBe(500000)
  })

  test("Annuler ferme la fenêtre sans rien enregistrer", async () => {
    const dialog = await openModal("mock-property-001")

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect((await PropertiesMock.get("mock-property-001")).price).toBe(450000)
  })
})
