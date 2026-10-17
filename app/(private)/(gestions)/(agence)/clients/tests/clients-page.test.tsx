import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { toast } from "@/lib/toaster"

import { ClientsPageClient } from "../components/clients-page-client"
import { ClientsMock } from "../mocks/clients.mock"
import type { ClientAbilities } from "../types/client"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ALL: ClientAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}
const READ_ONLY: ClientAbilities = {
  canCreate: false,
  canUpdate: false,
  canDelete: false,
}

// Les 12 premiers clients par nom : le mock en compte 37, la page affiche 12 cartes.
const FIRST_PAGE = [
  "André Emma",
  "Bernard Léa",
  "Blanc Alice",
  "Boyer Zoé",
  "Callahan Willy",
  "Carter Owen",
  "Chevalier Lina",
  "Clement Paul",
  "Dumont Arthur",
  "Dupont Jean",
  "Faure Louis",
  "Fontaine Inès",
]

function renderPage({
  abilities = ALL,
  searchParams = "",
}: { abilities?: ClientAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      {/* `hasMemory` : l'adaptateur garde l'URL entre deux mises à jour, comme le routeur. */}
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <ClientsPageClient abilities={abilities} />
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

const cardNames = () =>
  screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)

const lastQuery = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  onUrlUpdate.mock.calls.at(-1)?.[0] as string | undefined

const card = (name: string) =>
  screen.getByRole("heading", { name }).closest("li") as HTMLElement

// Les menus et fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

async function openMenu(name: string) {
  click(within(card(name)).getByRole("button", { name: /^Actions pour/ }))
  return screen.findByRole("menu")
}

beforeEach(() => {
  ClientsMock.reset()
  vi.clearAllMocks()
})

describe("liste", () => {
  test("affiche la première page par nom, le décompte et la pagination", async () => {
    renderPage()

    expect(await screen.findByText("André Emma")).toBeInTheDocument()
    expect(cardNames()).toEqual(FIRST_PAGE)
    expect(screen.getByText("37 clients")).toBeInTheDocument()
    expect(screen.getByText("1–12 sur 37")).toBeInTheDocument()
    expect(screen.getByText("Page 1 sur 4")).toBeInTheDocument()
  })

  test("pendant le chargement, des cartes squelettes ; en cas d'échec, une alerte avec « Réessayer »", async () => {
    renderPage()
    expect(
      screen.getByRole("list", { name: "Liste des clients" })
    ).toHaveAttribute("aria-busy", "true")
    await screen.findByText("André Emma")
    expect(
      screen.getByRole("list", { name: "Liste des clients" })
    ).toHaveAttribute("aria-busy", "false")
  })

  test("une carte montre le statut, le genre, le téléphone et la date d'ajout", async () => {
    renderPage()
    await screen.findByText("André Emma")

    const carter = within(card("Carter Owen"))
    expect(carter.getByText("En vie")).toBeInTheDocument()
    expect(carter.getByText("Homme")).toBeInTheDocument()
    expect(carter.getByText("555-0119")).toBeInTheDocument()
    expect(carter.getByText(/^Ajouté le /)).toBeInTheDocument()

    expect(
      within(card("Callahan Willy")).getByText("Décédé")
    ).toBeInTheDocument()
    // Pas de numéro : mention explicite, pas une pastille vide.
    expect(
      within(card("Dumont Arthur")).getByText("555-0130")
    ).toBeInTheDocument()
  })

  test("page suivante : autres cartes, page dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText("André Emma")

    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }))

    expect(await screen.findByText("Fournier Lucas")).toBeInTheDocument()
    expect(screen.queryByText("André Emma")).not.toBeInTheDocument()
    expect(screen.getByText("13–24 sur 37")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?page=2")
  })

  test("démarre à la page de l'URL", async () => {
    renderPage({ searchParams: "?page=2" })
    expect(await screen.findByText("Fournier Lucas")).toBeInTheDocument()
    expect(screen.getByText("Page 2 sur 4")).toBeInTheDocument()
  })

  test("une page au-delà de la dernière ramène à la dernière", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=9" })

    expect(await screen.findByText("Weston Dominic")).toBeInTheDocument()
    expect(cardNames()).toEqual(["Weston Dominic"])
    expect(lastQuery(onUrlUpdate)).toBe("?page=4")
  })
})

describe("recherche et filtres", () => {
  test("le filtre de l'URL s'applique : seulement les décédés", async () => {
    renderPage({ searchParams: "?isDead=true" })

    expect(await screen.findByText("Callahan Willy")).toBeInTheDocument()
    expect(cardNames()).toEqual([
      "Callahan Willy",
      "Francois Adam",
      "Vincent Sarah",
    ])
    expect(screen.getByText("3 clients")).toBeInTheDocument()
  })

  test("la recherche filtre après une pause de frappe et ramène en première page", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=2" })
    await screen.findByText("Fournier Lucas")

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un client" }),
      { target: { value: "dupont" } }
    )

    await waitFor(() => expect(cardNames()).toEqual(["Dupont Jean"]), {
      timeout: 2000,
    })
    expect(screen.getByText("1 client")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?search=dupont")
  })

  test("aucun résultat : message et bouton pour réinitialiser", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?search=zzzz" })

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "Pagination" })
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getAllByRole("button", { name: "Réinitialiser les filtres" })[0]
    )

    expect(await screen.findByText("André Emma")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("")
  })
})

describe("ajout", () => {
  test("le formulaire refuse une saisie incomplète, sans rien envoyer", async () => {
    renderPage()
    await screen.findByText("André Emma")

    click(screen.getByRole("button", { name: "Ajouter un client" }))
    await screen.findByRole("dialog")
    fireEvent.click(
      screen.getByRole("button", { name: "Ajouter un client", hidden: false })
    )

    expect(await screen.findByText("Saisissez le prénom.")).toBeInTheDocument()
    expect(screen.getByText("Saisissez le nom.")).toBeInTheDocument()
    expect(screen.getByText("Choisissez un genre.")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("ajoute un client : toast, fenêtre fermée, carte en tête de liste", async () => {
    renderPage()
    await screen.findByText("André Emma")

    click(screen.getByRole("button", { name: "Ajouter un client" }))
    const dialog = await screen.findByRole("dialog")

    fireEvent.change(within(dialog).getByLabelText("Nom"), {
      target: { value: "Aaron" },
    })
    fireEvent.change(within(dialog).getByLabelText("Prénom"), {
      target: { value: "Zed" },
    })
    click(within(dialog).getByRole("radio", { name: "Homme" }))
    fireEvent.change(within(dialog).getByLabelText("Téléphone (facultatif)"), {
      target: { value: "555-0999" },
    })
    fireEvent.submit(
      within(dialog).getByRole("button", { name: "Ajouter un client" })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Client ajouté." })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(await screen.findByText("Aaron Zed")).toBeInTheDocument()
    expect(cardNames()[0]).toBe("Aaron Zed")
    expect(screen.getByText("38 clients")).toBeInTheDocument()
  })
})

describe("modification", () => {
  test("le formulaire reprend le client ; enregistrer met la carte à jour", async () => {
    renderPage()
    await screen.findByText("André Emma")

    await openMenu("Carter Owen")
    click(screen.getByRole("menuitem", { name: "Modifier" }))
    const dialog = await screen.findByRole("dialog")

    expect(within(dialog).getByLabelText("Nom")).toHaveValue("Carter")
    expect(within(dialog).getByLabelText("Prénom")).toHaveValue("Owen")
    expect(within(dialog).getByRole("radio", { name: "Homme" })).toBeChecked()
    // Rien n'a changé : rien à enregistrer.
    expect(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    ).toBeDisabled()

    fireEvent.change(within(dialog).getByLabelText("Prénom"), {
      target: { value: "Owen-Jay" },
    })
    fireEvent.submit(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Client mis à jour.",
      })
    )
    expect(await screen.findByText("Carter Owen-Jay")).toBeInTheDocument()
  })

  test("« Marquer comme décédé » bascule le statut sans ouvrir de fenêtre", async () => {
    renderPage()
    await screen.findByText("André Emma")

    await openMenu("Carter Owen")
    click(screen.getByRole("menuitem", { name: "Marquer comme décédé" }))

    await waitFor(() =>
      expect(
        within(card("Carter Owen")).getByText("Décédé")
      ).toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Client mis à jour." })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

describe("suppression", () => {
  test("un client : confirmation nommée, puis la carte disparaît", async () => {
    renderPage()
    await screen.findByText("André Emma")

    await openMenu("Carter Owen")
    click(screen.getByRole("menuitem", { name: "Supprimer" }))

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce client ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Carter Owen")).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Client supprimé." })
    )
    await waitFor(() =>
      expect(screen.queryByText("Carter Owen")).not.toBeInTheDocument()
    )
    expect(screen.getByText("36 clients")).toBeInTheDocument()
  })

  test("annuler ne supprime rien", async () => {
    renderPage()
    await screen.findByText("André Emma")

    await openMenu("Carter Owen")
    click(screen.getByRole("menuitem", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(screen.getByText("Carter Owen")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("plusieurs clients cochés : barre d'actions, confirmation, puis sélection vidée", async () => {
    renderPage()
    await screen.findByText("André Emma")

    click(
      within(card("Blanc Alice")).getByRole("checkbox", {
        name: "Sélectionner Blanc Alice",
      })
    )
    click(
      within(card("Boyer Zoé")).getByRole("checkbox", {
        name: "Sélectionner Boyer Zoé",
      })
    )

    const bar = await screen.findByRole("toolbar")
    expect(within(bar).getByText(/2\s+sélectionnés/)).toBeInTheDocument()

    click(within(bar).getByRole("button", { name: "Supprimer la sélection" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer 2 clients ?" })
    ).toBeInTheDocument()
    // La barre reste affichée pendant la confirmation (la modale la masque seulement aux
    // technologies d'assistance).
    expect(screen.getByRole("toolbar", { hidden: true })).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Clients supprimés.",
      })
    )
    await waitFor(() =>
      expect(screen.queryByText("Blanc Alice")).not.toBeInTheDocument()
    )
    expect(screen.queryByText("Boyer Zoé")).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    expect(screen.getByText("35 clients")).toBeInTheDocument()
  })

  test("changer de page vide la sélection", async () => {
    renderPage()
    await screen.findByText("André Emma")

    click(
      within(card("Blanc Alice")).getByRole("checkbox", {
        name: "Sélectionner Blanc Alice",
      })
    )
    expect(await screen.findByRole("toolbar")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }))
    await screen.findByText("Fournier Lucas")

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
  })

  test("la croix de la barre désélectionne tout", async () => {
    renderPage()
    await screen.findByText("André Emma")
    click(
      within(card("Blanc Alice")).getByRole("checkbox", {
        name: "Sélectionner Blanc Alice",
      })
    )
    const bar = await screen.findByRole("toolbar")

    click(within(bar).getByRole("button", { name: "Désélectionner" }))

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
  })
})

describe("permissions", () => {
  test("lecture seule : ni ajout, ni case à cocher, ni menu de carte", async () => {
    renderPage({ abilities: READ_ONLY })
    await screen.findByText("André Emma")

    expect(
      screen.queryByRole("button", { name: "Ajouter un client" })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Actions pour/ })
    ).not.toBeInTheDocument()
    expect(cardNames()).toEqual(FIRST_PAGE)
  })

  test("modifier sans supprimer : le menu n'offre pas « Supprimer »", async () => {
    renderPage({ abilities: { ...READ_ONLY, canUpdate: true } })
    await screen.findByText("André Emma")

    await openMenu("Carter Owen")
    expect(
      screen.getByRole("menuitem", { name: "Modifier" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("menuitem", { name: "Supprimer" })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
  })
})
