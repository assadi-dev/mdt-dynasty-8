import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

const navigation = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock("next/navigation", () => ({
  // Le `ModalProvider` ferme sa fenêtre quand la route change.
  usePathname: () => "/properties/editor",
  useRouter: () => ({
    push: navigation.push,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { NotFound } from "@/core/http/http-errors"
import { APP_PAGES } from "@/core/page-and-routes"
import { toast } from "@/lib/toaster"

import { PropertiesMock } from "../mocks/properties.mock"
import { PropertyEditorPageClient } from "../editor/components/property-editor-page-client"

const LOFT = "mock-property-001"

// Les fenêtres, les listes et les interrupteurs de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderEditor(props: { id?: string; canDelete?: boolean } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <PropertyEditorPageClient {...props} />
      </ModalProvider>
    </QueryClientProvider>
  )
}

const typeSelect = () => screen.getByRole("combobox", { name: "Type de bien" })
const optionsLoaded = () => waitFor(() => expect(typeSelect()).toBeEnabled())

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("création (/properties/editor)", () => {
  test("montre le formulaire vide, sans « Supprimer »", async () => {
    renderEditor()
    await optionsLoaded()

    expect(screen.getByLabelText("Nom du bien")).toHaveValue("")
    expect(
      screen.getByRole("button", { name: "Ajouter un bien" })
    ).toBeEnabled()
    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
  })

  test("Annuler ramène à la liste des biens", async () => {
    renderEditor()
    await optionsLoaded()

    click(screen.getByRole("button", { name: "Annuler" }))

    expect(navigation.push).toHaveBeenCalledWith(APP_PAGES.properties.path)
  })

  test("un bien créé ramène à la liste", async () => {
    renderEditor()
    await optionsLoaded()
    fireEvent.change(screen.getByLabelText("Nom du bien"), {
      target: { value: "Studio Del Perro" },
    })
    click(typeSelect())
    click(await screen.findByRole("option", { name: "Garage" }))
    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    )
    fireEvent.change(screen.getByLabelText("Adresse"), {
      target: { value: "12 Del Perro Beach" },
    })
    fireEvent.change(screen.getByLabelText("Prix ($)"), {
      target: { value: "180000" },
    })

    fireEvent.submit(screen.getByRole("button", { name: "Ajouter un bien" }))

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(APP_PAGES.properties.path)
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Bien ajouté." })
    expect((await PropertiesMock.get("mock-property-006")).name).toBe(
      "Studio Del Perro"
    )
  })
})

describe("modification (/properties/editor/[id])", () => {
  test("squelette pendant le chargement, puis le formulaire du bien", async () => {
    const { container } = renderEditor({ id: LOFT, canDelete: true })
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()

    expect(await screen.findByLabelText("Nom du bien")).toHaveValue(
      "Loft Vinewood Hills"
    )
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled()
  })

  test("un bien modifié ramène à la liste", async () => {
    renderEditor({ id: LOFT })
    const name = await screen.findByLabelText("Nom du bien")
    await optionsLoaded()

    fireEvent.change(name, { target: { value: "Loft Vinewood Premium" } })
    fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(APP_PAGES.properties.path)
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Bien mis à jour." })
    expect((await PropertiesMock.get(LOFT)).name).toBe("Loft Vinewood Premium")
  })

  test("un bien inconnu affiche « introuvable » et un lien vers la liste", async () => {
    renderEditor({ id: "absent" })

    expect(await screen.findByText("Bien introuvable")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Retour aux biens" })
    ).toHaveAttribute("href", APP_PAGES.properties.path)
    expect(screen.queryByLabelText("Nom du bien")).not.toBeInTheDocument()
  })

  test("une panne de chargement propose de réessayer, sans prétendre que le bien n'existe pas", async () => {
    const get = vi
      .spyOn(PropertiesMock, "get")
      .mockRejectedValueOnce(new Error("panne"))
    renderEditor({ id: LOFT })

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(screen.queryByText("Bien introuvable")).not.toBeInTheDocument()

    click(screen.getByRole("button", { name: "Réessayer" }))

    expect(await screen.findByLabelText("Nom du bien")).toHaveValue(
      "Loft Vinewood Hills"
    )
    get.mockRestore()
  })

  test("« Supprimer » est masqué sans le droit de supprimer", async () => {
    renderEditor({ id: LOFT, canDelete: false })
    await screen.findByLabelText("Nom du bien")

    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
  })

  test("supprimer demande confirmation, puis ramène à la liste", async () => {
    renderEditor({ id: LOFT, canDelete: true })
    await screen.findByLabelText("Nom du bien")

    click(screen.getByRole("button", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce bien ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Loft Vinewood Hills")).toBeInTheDocument()
    // Rien n'est supprimé tant qu'on n'a pas confirmé.
    expect(await PropertiesMock.get(LOFT)).toBeDefined()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(APP_PAGES.properties.path)
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Bien supprimé." })
    await expect(PropertiesMock.get(LOFT)).rejects.toBeInstanceOf(NotFound)
  })

  test("annuler la confirmation ne supprime rien", async () => {
    renderEditor({ id: LOFT, canDelete: true })
    await screen.findByLabelText("Nom du bien")

    click(screen.getByRole("button", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(navigation.push).not.toHaveBeenCalled()
    expect((await PropertiesMock.get(LOFT)).name).toBe("Loft Vinewood Hills")
  })
})
