import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import type { Client } from "@/features/clients/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ClientFormModal } from "../components/modal/client-form-modal"
import { ClientsMock } from "../mocks/clients.mock"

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

function Opener({ client }: { client?: Client }) {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({ components: <ClientFormModal client={client} />, size: "lg" })
      }
    >
      Ouvrir
    </button>
  )
}

async function openModal(search?: string) {
  const client = search
    ? (await ClientsMock.list({ search, page: 1, pageSize: 5 })).items[0]
    : undefined
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ModalProvider>
        <Opener client={client} />
      </ModalProvider>
    </QueryClientProvider>
  )
  click(screen.getByRole("button", { name: "Ouvrir" }))
  return screen.findByRole("dialog")
}

beforeEach(() => {
  ClientsMock.reset()
})

describe("ClientFormModal", () => {
  test("ajout : un médaillon d'icône à gauche du titre, pas d'avatar", async () => {
    const dialog = await openModal()

    expect(
      within(dialog).getByRole("heading", { name: "Ajouter un client" })
    ).toBeInTheDocument()
    expect(
      dialog.querySelector('[data-slot="modal-icon-badge"]')
    ).not.toBeNull()
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument()
  })

  test("modification : l'avatar du client, avec ses initiales, à gauche du titre", async () => {
    const dialog = await openModal("drake")

    expect(
      within(dialog).getByRole("heading", { name: "Modifier le client" })
    ).toBeInTheDocument()
    const avatar = within(dialog).getByRole("img", { name: "Malick Drake" })
    expect(within(avatar).getByText("MD")).toBeInTheDocument()
    expect(dialog.querySelector('[data-slot="modal-icon-badge"]')).toBeNull()
    // Le formulaire reprend le client.
    expect(within(dialog).getByLabelText("Nom")).toHaveValue("Drake")
  })

  test("un prénom en deux mots garde les initiales de la carte (JG, pas JM)", async () => {
    const dialog = await openModal("gates")

    const avatar = within(dialog).getByRole("img", {
      name: "Joseph Merlin Gates",
    })
    expect(within(avatar).getByText("JG")).toBeInTheDocument()
    expect(within(avatar).queryByText("JM")).not.toBeInTheDocument()
  })
})
