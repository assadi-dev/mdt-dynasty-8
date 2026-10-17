import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { toast } from "@/lib/toaster"

import { ClientForm } from "../components/form/client-form"
import { ClientsMock } from "../mocks/clients.mock"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

function setup(clientId?: string) {
  const onSuccess = vi.fn()
  const onCancel = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ClientsMock.get(clientId ?? "mock-client-001").then((client) => {
    render(
      <QueryClientProvider client={queryClient}>
        <ClientForm
          client={clientId ? client : undefined}
          onSuccess={onSuccess}
          onCancel={onCancel}
        />
      </QueryClientProvider>
    )
    return { onSuccess, onCancel, client }
  })
}

const click = (element: HTMLElement) => {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

beforeEach(() => {
  ClientsMock.reset()
  vi.clearAllMocks()
})

describe("ClientForm en modification", () => {
  test("reprend le client ; enregistrer est désactivé tant que rien n'a changé", async () => {
    await setup("mock-client-001")

    expect(screen.getByLabelText("Nom")).toHaveValue("Drake")
    expect(screen.getByLabelText("Prénom")).toHaveValue("Malick")
    expect(screen.getByLabelText("Téléphone (facultatif)")).toHaveValue(
      "555-0064"
    )
    expect(screen.getByRole("radio", { name: "Homme" })).toBeChecked()
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled()
    // « Personnage décédé » se propose en modification.
    expect(screen.getByText("Personnage décédé")).toBeInTheDocument()
  })

  test("enregistre la modification : toast et fermeture", async () => {
    const { onSuccess } = await setup("mock-client-001")

    fireEvent.change(screen.getByLabelText("Prénom"), {
      target: { value: "Malick-Jay" },
    })
    fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Client mis à jour.",
      })
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect((await ClientsMock.get("mock-client-001")).firstName).toBe(
      "Malick-Jay"
    )
  })

  test("marque le client décédé avec l'interrupteur", async () => {
    await setup("mock-client-001")

    click(screen.getByRole("switch", { name: "Personnage décédé" }))
    fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Client mis à jour.",
      })
    )
    expect((await ClientsMock.get("mock-client-001")).isDead).toBe(true)
  })

  test("un téléphone vidé efface le numéro", async () => {
    await setup("mock-client-001")

    fireEvent.change(screen.getByLabelText("Téléphone (facultatif)"), {
      target: { value: "" },
    })
    fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect((await ClientsMock.get("mock-client-001")).phone).toBe("")
  })

  test("Annuler signale l'abandon sans rien enregistrer", async () => {
    const { onCancel } = await setup("mock-client-001")

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })
})
