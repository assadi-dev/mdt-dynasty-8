import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useContext } from "react"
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

import {
  PageHeaderProvider,
  pageHeaderContext,
} from "@/components/shared/DashboardLayout/components/page-header-provider"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { NotFound } from "@/core/http/http-errors"
import { APP_PAGES } from "@/core/page-and-routes"
import { toast } from "@/lib/toaster"

import { PropertiesMock } from "../mocks/properties.mock"
import { PropertyEditorPageClient } from "../editor/components/property-editor-page-client"

const VILLA = "mock-property-001"

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ce que la topbar du shell afficherait : le titre, le sous-titre et le parent de la page.
function HeaderProbe() {
  const header = useContext(pageHeaderContext)?.header
  return (
    <div data-testid="header">
      {header
        ? `${header.title} | ${header.subtitle} | ${header.parentHref}`
        : "—"}
    </div>
  )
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
      <PageHeaderProvider>
        <ModalProvider>
          <HeaderProbe />
          <PropertyEditorPageClient {...props} />
        </ModalProvider>
      </PageHeaderProvider>
    </QueryClientProvider>
  )
}

const header = () => screen.getByTestId("header").textContent
const stepper = () =>
  screen.getByRole("navigation", { name: "Étapes de l'éditeur de bien" })
const currentStep = () =>
  within(stepper())
    .getByRole("button", { current: "step" })
    .textContent?.replace(/^\d/, "")

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("création (/properties/editor)", () => {
  test("montre l'éditeur à l'étape 1, sans « Supprimer » ni « Enregistrer » du haut : ils n'existent qu'en modification", async () => {
    renderEditor()

    expect(await screen.findByRole("navigation")).toBeInTheDocument()
    expect(currentStep()).toBe("Le bien")
    expect(screen.getByRole("button", { name: "Continuer" })).toBeEnabled()
    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Enregistr/ })
    ).not.toBeInTheDocument()
  })

  test("la topbar annonce « Ajouter un bien immobilier » et l'étape, « Biens » est le parent", () => {
    renderEditor()

    expect(header()).toBe(
      `Ajouter un bien immobilier | Étape 1 sur 4 — Le bien | ${APP_PAGES.manageProperties.path}`
    )
  })
})

describe("modification (/properties/editor/[id])", () => {
  test("squelette pendant le chargement, puis l'éditeur avec le bien", async () => {
    const { container } = renderEditor({ id: VILLA, canDelete: true })
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()

    expect(await screen.findByRole("navigation")).toBeInTheDocument()
    expect(await screen.findByText("Villa Vespucci Beach")).toBeInTheDocument()
  })

  test("la topbar annonce « Modifier un bien immobilier » dès le chargement", () => {
    renderEditor({ id: VILLA })

    expect(header()).toBe(
      `Modifier un bien immobilier | Étape 1 sur 4 — Le bien | ${APP_PAGES.manageProperties.path}`
    )
  })

  test("le sous-titre de la topbar suit l'étape", async () => {
    renderEditor({ id: VILLA })
    await screen.findByRole("navigation")

    fireEvent.click(screen.getByRole("button", { name: "Continuer" }))

    await waitFor(() =>
      expect(header()).toContain("Étape 2 sur 4 — Adresse et localisation")
    )
  })

  test("enregistrer à la dernière étape ramène à la liste", async () => {
    renderEditor({ id: VILLA })
    await screen.findByRole("navigation")
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    // La barre d'action, seul `type="submit"` : « Enregistrer » du haut de la page porte le même nom.
    fireEvent.click(
      screen
        .getAllByRole("button", { name: "Enregistrer" })
        .find((candidate) => candidate.getAttribute("type") === "submit")!
    )

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(
        APP_PAGES.manageProperties.path
      )
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Bien mis à jour." })
  })

  test("« Supprimer » et « Enregistrer » sont dans la même rangée, « Enregistrer » à droite", async () => {
    renderEditor({ id: VILLA, canDelete: true })
    await screen.findByRole("navigation")

    const remove = screen.getByRole("button", { name: "Supprimer" })
    const save = screen.getByRole("button", { name: "Enregistrer" })

    expect(remove.parentElement).toBe(save.parentElement)
    expect(
      remove.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  test("« Enregistrer » du haut s'affiche même sans le droit de supprimer", async () => {
    renderEditor({ id: VILLA, canDelete: false })
    await screen.findByRole("navigation")

    expect(
      screen.getByRole("button", { name: "Enregistrer" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
  })

  test("« Enregistrer » du haut : loader, mise à jour et toast, sans retour à la liste", async () => {
    renderEditor({ id: VILLA })
    await screen.findByRole("navigation")

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }))

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: /Enregistrement/ })[0]
      ).toHaveAttribute("aria-busy", "true")
    )
    await waitFor(
      () =>
        expect(toast.success).toHaveBeenCalledWith({
          title: "Bien mis à jour.",
        }),
      { timeout: 4000 }
    )
    // Seul ce bouton reste sur la page (l'enregistrement final de la barre d'action, lui, ramène à la liste).
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled()
    )
    expect(navigation.push).not.toHaveBeenCalled()
    expect(screen.getByRole("navigation")).toBeInTheDocument()
  })

  test("un bien inconnu affiche « introuvable » et un lien vers la liste", async () => {
    renderEditor({ id: "absent" })

    expect(await screen.findByText("Bien introuvable")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Retour aux biens" })
    ).toHaveAttribute("href", APP_PAGES.manageProperties.path)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
  })

  test("une panne de chargement propose de réessayer, sans prétendre que le bien n'existe pas", async () => {
    const get = vi
      .spyOn(PropertiesMock, "get")
      .mockRejectedValueOnce(new Error("panne"))
    renderEditor({ id: VILLA })

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(screen.queryByText("Bien introuvable")).not.toBeInTheDocument()

    click(screen.getByRole("button", { name: "Réessayer" }))

    expect(await screen.findByRole("navigation")).toBeInTheDocument()
    get.mockRestore()
  })

  test("« Supprimer » est masqué sans le droit de supprimer", async () => {
    renderEditor({ id: VILLA, canDelete: false })
    await screen.findByRole("navigation")

    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
  })

  test("supprimer demande confirmation, puis ramène à la liste", async () => {
    renderEditor({ id: VILLA, canDelete: true })
    await screen.findByRole("navigation")

    click(screen.getByRole("button", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce bien ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Villa Vespucci Beach")).toBeInTheDocument()
    // Rien n'est supprimé tant qu'on n'a pas confirmé.
    expect(await PropertiesMock.get(VILLA)).toBeDefined()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(
        APP_PAGES.manageProperties.path
      )
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Bien supprimé." })
    await expect(PropertiesMock.get(VILLA)).rejects.toBeInstanceOf(NotFound)
  })

  test("annuler la confirmation ne supprime rien", async () => {
    renderEditor({ id: VILLA, canDelete: true })
    await screen.findByRole("navigation")

    click(screen.getByRole("button", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(navigation.push).not.toHaveBeenCalled()
    expect((await PropertiesMock.get(VILLA)).name).toBe("Villa Vespucci Beach")
  })
})
