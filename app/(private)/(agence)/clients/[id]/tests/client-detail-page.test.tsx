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

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: "/clients/mock-client-001",
}))

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({
    push: navigation.push,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}))
vi.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: vi.fn(), isSigningOut: false }),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

import { DashboardShell } from "@/components/shared/DashboardLayout/components/dashboard-shell"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { APP_PAGES } from "@/core/page-and-routes"
import { toast } from "@/lib/toaster"

import { ClientsMock } from "../../mocks/clients.mock"
import { ClientDetailPageClient } from "../components/client-detail-page-client"

const DRAKE = "mock-client-001"

// Les fenêtres, les onglets, les menus et les cases de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre un menu, choisit une option, puis attend que la liste soit refermée : un menu rouvert
// avant sa fermeture complète ignore le clic.
async function choose(trigger: HTMLElement, option: string) {
  click(trigger)
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

async function idOf(search: string) {
  const { items } = await ClientsMock.list({ search, pageSize: 5 })
  return items[0].id
}

function ui({
  id = DRAKE,
  canUpdate = true,
  canDelete = true,
  searchParams = "",
  onUrlUpdate = () => {},
}: {
  id?: string
  canUpdate?: boolean
  canDelete?: boolean
  searchParams?: string
  onUrlUpdate?: (queryString: string) => void
} = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  return (
    <QueryClientProvider client={queryClient}>
      {/* `hasMemory` : l'adaptateur garde l'URL entre deux mises à jour, comme le routeur. */}
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <ModalProvider>
          <ClientDetailPageClient
            id={id}
            canUpdate={canUpdate}
            canDelete={canDelete}
          />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

function renderDetail(options: Parameters<typeof ui>[0] = {}) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(ui({ ...options, onUrlUpdate }))
  return { onUrlUpdate }
}

const lastQuery = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  onUrlUpdate.mock.calls.at(-1)?.[0] as string | undefined

// Les titres de contrat affichés, dans l'ordre.
const contractTitles = () =>
  screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)

beforeEach(() => {
  ClientsMock.reset()
  vi.clearAllMocks()
  navigation.pathname = `/clients/${DRAKE}`
})

describe("carte profil", () => {
  test("squelette pendant le chargement, puis le client : nom, statut, tuiles, avatar", async () => {
    const { container } = render(ui())
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()

    expect(
      await screen.findByRole("heading", { level: 2, name: "Malick Drake" })
    ).toBeInTheDocument()
    const profile = screen.getByRole("region", { name: "Profil du client" })
    expect(within(profile).getByText("MD")).toBeInTheDocument()
    expect(within(profile).getByText("Actif")).toBeInTheDocument()
    expect(
      within(profile).getByText("Nom").nextElementSibling
    ).toHaveTextContent("Drake")
    expect(
      within(profile).getByText("Prénom").nextElementSibling
    ).toHaveTextContent("Malick")
    expect(
      within(profile).getByText("Téléphone").nextElementSibling
    ).toHaveTextContent("555-0064")
  })

  test("un client décédé porte la pastille « Décédé »", async () => {
    renderDetail({ id: await idOf("makua") })

    const profile = await screen.findByRole("region", {
      name: "Profil du client",
    })
    expect(within(profile).getByText("Décédé")).toBeInTheDocument()
    expect(within(profile).queryByText("Actif")).not.toBeInTheDocument()
  })

  test("sans téléphone : « Aucun numéro »", async () => {
    renderDetail({ id: await idOf("spencer") })

    const profile = await screen.findByRole("region", {
      name: "Profil du client",
    })
    expect(within(profile).getByText("Aucun numéro")).toBeInTheDocument()
  })

  test("droits : chaque bouton n'apparaît que pour qui peut l'utiliser", async () => {
    const { unmount } = render(ui({ canUpdate: false, canDelete: false }))
    await screen.findByRole("heading", { level: 2, name: "Malick Drake" })
    expect(
      screen.queryByRole("button", { name: "Modifier" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
    unmount()

    render(ui({ canUpdate: true, canDelete: false }))
    expect(
      await screen.findByRole("button", { name: "Modifier" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
  })

  test("client introuvable : message et retour à la liste", async () => {
    renderDetail({ id: "mock-client-999" })

    expect(await screen.findByText("Client introuvable")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Retour aux clients" })
    ).toHaveAttribute("href", APP_PAGES.clients.path)
    expect(
      screen.queryByRole("region", { name: "Profil du client" })
    ).not.toBeInTheDocument()
  })
})

describe("onglets et grille bento", () => {
  test("Contrats par défaut : les contrats du client, avec leurs détails", async () => {
    renderDetail()

    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })
    expect(contractTitles()).toEqual([
      "Appart Moyen - Appart Moyen Vide",
      "Villa Solaire - Suite Ouest",
      "Duplex Riverside",
    ])
    expect(
      screen.getByRole("heading", { level: 2, name: "Contrats" })
    ).toBeInTheDocument()

    const first = screen
      .getByRole("heading", { level: 3, name: /Appart Moyen/ })
      .closest("li") as HTMLElement
    expect(within(first).getByText("Appartement")).toBeInTheDocument()
    expect(within(first).getByText("En cours")).toBeInTheDocument()
    expect(
      within(first).getByText("Yetzin Solis • Location LS")
    ).toBeInTheDocument()
    expect(within(first).getByText("40")).toBeInTheDocument()
    expect(within(first).getByText("19-09-2026 à 02:18")).toBeInTheDocument()
    expect(
      within(first).getByText(/^Clé \d{4} · Facture —$/)
    ).toBeInTheDocument()
  })

  test("deux onglets seulement : Contrats et Documents", async () => {
    renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Contrats",
      "Documents",
    ])
    expect(screen.getByRole("tab", { name: "Contrats" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  test("les rangées alternent [large, étroite] puis [étroite, large]", async () => {
    renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    const cards = screen
      .getByRole("list", { name: "Contrats du client" })
      .querySelectorAll(":scope > li")
    expect(cards).toHaveLength(3)
    expect(cards[0]).toHaveClass("xl:col-span-2", "xl:col-start-1")
    expect(cards[1]).toHaveClass("xl:col-start-3")
    expect(cards[2]).toHaveClass("xl:col-start-1")
  })

  test("Documents : un état vide (pas de stockage de fichiers) ; la vue est dans l'URL", async () => {
    const { onUrlUpdate } = renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    click(screen.getByRole("tab", { name: "Documents" }))

    expect(await screen.findByText("Aucun document")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Documents" })
    ).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?view=documents")
    // Ni filtre ni pagination de contrats sur cette vue.
    expect(
      screen.queryByRole("combobox", { name: "Type de contrat" })
    ).not.toBeInTheDocument()
    expect(screen.queryByText("Page 1 sur 1")).not.toBeInTheDocument()
  })

  test("Documents : le bouton « Ajouter un fichier » est là et ne fait rien pour l'instant", async () => {
    renderDetail({ searchParams: "?view=documents" })

    const add = await screen.findByRole("button", {
      name: "Ajouter un fichier",
    })
    click(add)

    // Pas d'envoi tant que le stockage n'existe pas : ni message, ni fenêtre.
    expect(toast.info).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByText("Aucun document")).toBeInTheDocument()
  })

  test("Documents : sans le droit de modifier, pas de bouton d'ajout", async () => {
    renderDetail({ searchParams: "?view=documents", canUpdate: false })

    await screen.findByText("Aucun document")
    expect(
      screen.queryByRole("button", { name: "Ajouter un fichier" })
    ).not.toBeInTheDocument()
  })

  test("Contrats : pas de bouton d'ajout de fichier", async () => {
    renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    expect(
      screen.queryByRole("button", { name: "Ajouter un fichier" })
    ).not.toBeInTheDocument()
  })

  test("démarre sur la vue de l'URL ; l'ancien `onglet` n'est plus lu", async () => {
    const { unmount } = render(ui({ searchParams: "?view=documents" }))

    expect(
      await screen.findByRole("heading", { level: 2, name: "Documents" })
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Documents" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    unmount()

    render(ui({ searchParams: "?onglet=documents" }))
    expect(
      await screen.findByRole("heading", { level: 2, name: "Contrats" })
    ).toBeInTheDocument()
  })

  test("le type de contrat filtre la liste ; il est dans l'URL", async () => {
    const { onUrlUpdate } = renderDetail({ id: await idOf("makua") })
    await screen.findByRole("list", { name: "Contrats du client" })
    const kind = screen.getByRole("combobox", { name: "Type de contrat" })
    expect(kind).toHaveTextContent("Tous les types")

    await choose(kind, "Ventes")

    const sales = await screen.findByRole("list", { name: "Ventes du client" })
    expect(within(sales).getAllByRole("listitem")).toHaveLength(1)
    expect(within(sales).getByText(/• Vente$/)).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?kind=sale")
    expect(kind).toHaveTextContent("Ventes")
  })

  test("« Tous les types » retire le type de l'URL", async () => {
    const { onUrlUpdate } = renderDetail({
      id: await idOf("makua"),
      searchParams: "?kind=sale",
    })
    await screen.findByRole("list", { name: "Ventes du client" })

    await choose(
      screen.getByRole("combobox", { name: "Type de contrat" }),
      "Tous les types"
    )

    await screen.findByRole("list", { name: "Contrats du client" })
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("un type sans contrat : l'état vide du type (Drake n'a que des locations)", async () => {
    renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    await choose(
      screen.getByRole("combobox", { name: "Type de contrat" }),
      "Ventes"
    )

    expect(await screen.findByText("Aucune vente")).toBeInTheDocument()
  })

  test("les prestiges : le contrat prestige est listé", async () => {
    renderDetail({
      id: await idOf("bernard"),
      searchParams: "?kind=prestige",
    })

    const list = await screen.findByRole("list", {
      name: "Prestiges du client",
    })
    expect(within(list).getAllByRole("listitem")).toHaveLength(1)
    expect(within(list).getByText(/• Prestige$/)).toBeInTheDocument()
  })

  test("le statut filtre la liste (En cours, Terminé, Annulé) ; il est dans l'URL", async () => {
    const { onUrlUpdate } = renderDetail()
    await screen.findByRole("list", { name: "Contrats du client" })
    const status = screen.getByRole("combobox", { name: "Statut du contrat" })
    expect(status).toHaveTextContent("Tous les statuts")

    click(status)
    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Tous les statuts", "En cours", "Terminé", "Annulé"])
    click(screen.getByRole("option", { name: "Terminé" }))

    await waitFor(() =>
      expect(contractTitles()).toEqual(["Villa Solaire - Suite Ouest"])
    )
    expect(lastQuery(onUrlUpdate)).toBe("?status=done")
    expect(status).toHaveTextContent("Terminé")
  })

  test("un statut sans contrat : « Aucun résultat » ; « Effacer les filtres » rend tous les contrats", async () => {
    const { onUrlUpdate } = renderDetail({ searchParams: "?status=cancelled" })

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    click(screen.getByRole("button", { name: "Effacer les filtres" }))

    await waitFor(() => expect(contractTitles()).toHaveLength(3))
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("un contrat annulé : pastille « Annulé »", async () => {
    renderDetail({ id: await idOf("makua"), searchParams: "?status=cancelled" })

    const list = await screen.findByRole("list", { name: "Contrats du client" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(1)
    expect(within(list).getByText("Annulé")).toBeInTheDocument()
  })

  test("un statut qui n'est pas dans le menu (`signed`) est ignoré dans l'URL", async () => {
    renderDetail({ searchParams: "?status=signed" })

    await screen.findByRole("list", { name: "Contrats du client" })
    expect(contractTitles()).toHaveLength(3)
    expect(
      screen.getByRole("combobox", { name: "Statut du contrat" })
    ).toHaveTextContent("Tous les statuts")
  })

  test("le tri par date de création : récents d'abord par défaut, anciens d'abord sur demande", async () => {
    const { onUrlUpdate } = renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })
    const sort = screen.getByRole("combobox", {
      name: "Trier par date de création",
    })
    expect(sort).toHaveTextContent("Date de création")

    await choose(sort, "Plus anciens d'abord")

    await waitFor(() =>
      expect(contractTitles()).toEqual([
        "Duplex Riverside",
        "Villa Solaire - Suite Ouest",
        "Appart Moyen - Appart Moyen Vide",
      ])
    )
    expect(lastQuery(onUrlUpdate)).toBe("?orderDirection=asc")
  })

  test("revenir à « Plus récents d'abord » retire le tri de l'URL", async () => {
    const { onUrlUpdate } = renderDetail({
      searchParams: "?orderDirection=asc",
    })
    await screen.findByRole("heading", { level: 3, name: /Duplex Riverside/ })
    expect(contractTitles()[0]).toBe("Duplex Riverside")

    await choose(
      screen.getByRole("combobox", { name: "Trier par date de création" }),
      "Plus récents d'abord"
    )

    await waitFor(() =>
      expect(contractTitles()[0]).toBe("Appart Moyen - Appart Moyen Vide")
    )
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("changer de vue repart d'une liste neuve : plus de filtre, de tri ni de recherche", async () => {
    const { onUrlUpdate } = renderDetail({
      searchParams:
        "?kind=location&status=done&orderDirection=asc&search=villa",
    })
    await screen.findByRole("heading", { level: 3, name: /Villa Solaire/ })

    click(screen.getByRole("tab", { name: "Documents" }))
    await screen.findByText("Aucun document")
    expect(lastQuery(onUrlUpdate)).toBe("?view=documents")

    click(screen.getByRole("tab", { name: "Contrats" }))
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("la recherche filtre après une pause de frappe ; sans résultat, on peut l'effacer", async () => {
    const { onUrlUpdate } = renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un contrat" }),
      {
        target: { value: "villa" },
      }
    )
    await waitFor(
      () => expect(contractTitles()).toEqual(["Villa Solaire - Suite Ouest"]),
      {
        timeout: 2000,
      }
    )
    expect(lastQuery(onUrlUpdate)).toBe("?search=villa")

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzzz" },
    })
    expect(
      await screen.findByText("Aucun résultat", {}, { timeout: 2000 })
    ).toBeInTheDocument()

    click(screen.getByRole("button", { name: "Effacer les filtres" }))
    await waitFor(() => expect(contractTitles()).toHaveLength(3))
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("la pagination : « Page 1 sur 1 » et 5 éléments par page", async () => {
    renderDetail()
    await screen.findByRole("heading", { level: 3, name: /Appart Moyen/ })

    expect(screen.getByText("Page 1 sur 1")).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Nombre d'éléments par page" })
    ).toHaveTextContent("5")
  })
})

describe("modifier", () => {
  test("« Modifier » ouvre la fenêtre avec l'avatar du client ; enregistrer met la fiche à jour", async () => {
    renderDetail()
    click(await screen.findByRole("button", { name: "Modifier" }))

    const dialog = await screen.findByRole("dialog", {
      name: "Modifier le client",
    })
    const avatar = within(dialog).getByRole("img", { name: "Malick Drake" })
    expect(within(avatar).getByText("MD")).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Nom")).toHaveValue("Drake")

    fireEvent.change(within(dialog).getByLabelText("Téléphone (facultatif)"), {
      target: { value: "555-7777" },
    })
    fireEvent.submit(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Client mis à jour.",
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    const profile = screen.getByRole("region", { name: "Profil du client" })
    await waitFor(() =>
      expect(
        within(profile).getByText("Téléphone").nextElementSibling
      ).toHaveTextContent("555-7777")
    )
  })
})

describe("supprimer", () => {
  test("« Supprimer » demande confirmation, puis supprime et ramène à la liste", async () => {
    renderDetail()
    click(await screen.findByRole("button", { name: "Supprimer" }))

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce client ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Malick Drake")).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Client supprimé." })
    )
    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(APP_PAGES.clients.path)
    )
    // Le client n'existe plus dans le mock.
    await expect(ClientsMock.get(DRAKE)).rejects.toThrow()
    // La page n'affiche pas « introuvable » en attendant le changement de route.
    expect(screen.queryByText("Client introuvable")).not.toBeInTheDocument()
  })

  test("annuler la confirmation ne supprime rien", async () => {
    renderDetail()
    click(await screen.findByRole("button", { name: "Supprimer" }))
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(navigation.push).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
    await expect(ClientsMock.get(DRAKE)).resolves.toBeTruthy()
  })
})

describe("titre de la topbar", () => {
  test("le nom du client devient le titre, « Fiche client » le sous-titre, et le fil d'Ariane le nomme", async () => {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })
    render(
      <QueryClientProvider client={queryClient}>
        <NuqsTestingAdapter hasMemory>
          <ModalProvider>
            <DashboardShell
              user={{
                name: "Admin Admin",
                email: "admin@dynasty8.us",
                roleName: "Admin",
                permissions: [],
              }}
              defaultOpen
            >
              <ClientDetailPageClient id={DRAKE} canUpdate canDelete />
            </DashboardShell>
          </ModalProvider>
        </NuqsTestingAdapter>
      </QueryClientProvider>
    )

    expect(
      await screen.findByRole("heading", { level: 1, name: "Malick Drake" })
    ).toBeInTheDocument()
    expect(screen.getByText("Fiche client")).toBeInTheDocument()
    const trail = screen.getByRole("navigation", { name: "Fil d'Ariane" })
    expect(
      within(trail).getByRole("link", { name: "Clients" })
    ).toHaveAttribute("href", APP_PAGES.clients.path)
  })
})
