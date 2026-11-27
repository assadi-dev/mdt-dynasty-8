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

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { APP_PAGES } from "@/core/page-and-routes"
import { toast } from "@/lib/toaster"

import { ClientCard } from "../components/card/client-card"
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

// Les noms (« Prénom Nom ») d'une page du mock, les plus récents d'abord comme la page.
async function pageNames(page: number, pageSize = 15) {
  const { items } = await ClientsMock.list({
    orderBy: "createdAt",
    orderDirection: "desc",
    page,
    pageSize,
  })
  return items.map((client) => `${client.firstName} ${client.lastName}`)
}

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
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <ClientsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

// Le nom de chaque carte de la page, dans l'ordre.
const shownNames = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelector("span[title]")?.textContent)

const lastQuery = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  onUrlUpdate.mock.calls.at(-1)?.[0] as string | undefined

const card = (name: string) =>
  screen.getByText(name).closest("li") as HTMLElement

// Les listes, fenêtres et cases de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre le menu d'état, choisit une option, puis attend que la liste soit refermée : un menu
// rouvert avant sa fermeture complète ignore le clic.
async function chooseState(option: string) {
  click(screen.getByRole("combobox", { name: "Filtrer par état" }))
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

// Les noms (« Prénom Nom ») des clients actifs ou décédés du mock, les plus récents d'abord.
async function namesWhere(isDead: boolean, pageSize = 15) {
  const { items } = await ClientsMock.list({
    isDead,
    orderBy: "createdAt",
    orderDirection: "desc",
    pageSize,
  })
  return items.map((client) => `${client.firstName} ${client.lastName}`)
}

beforeEach(() => {
  ClientsMock.reset()
  vi.clearAllMocks()
})

describe("liste", () => {
  test("affiche la première page, les plus récents d'abord : 15 cartes, la barre d'outils et la pagination", async () => {
    renderPage()

    await screen.findByText("Malick Drake")
    expect(shownNames()).toEqual(await pageNames(1))
    expect(shownNames()).toHaveLength(15)

    expect(
      screen.getByRole("searchbox", { name: "Rechercher un client" })
    ).toHaveAttribute("placeholder", "Rechercher un client...")
    expect(
      screen.getByRole("button", { name: "Sélectionner" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeInTheDocument()
    expect(screen.getByText("Page 1 sur 3")).toBeInTheDocument()
  })

  test("pendant le chargement la liste est occupée, puis ne l'est plus", async () => {
    renderPage()
    const list = screen.getByRole("list", { name: "Liste des clients" })
    expect(list).toHaveAttribute("aria-busy", "true")
    await screen.findByText("Malick Drake")
    expect(
      screen.getByRole("list", { name: "Liste des clients" })
    ).toHaveAttribute("aria-busy", "false")
  })

  test("une carte montre le nom, le statut, le téléphone, les contrats et les documents", async () => {
    renderPage({ searchParams: "?pageSize=60" })
    await screen.findByText("Malick Drake")

    const drake = within(card("Malick Drake"))
    expect(drake.getByText("Actif")).toBeInTheDocument()
    expect(drake.getByText("555-0064")).toBeInTheDocument()
    expect(drake.getByText("3 contrats")).toBeInTheDocument()
    expect(drake.getByText("4 documents")).toBeInTheDocument()
    expect(drake.getByText("MD")).toBeInTheDocument()

    const makua = within(card("Gadalero Makua"))
    expect(makua.getByText("Décédé")).toBeInTheDocument()
    expect(makua.getByText("4 contrats")).toBeInTheDocument()
    expect(makua.getByText("3 documents")).toBeInTheDocument()

    expect(
      within(card("Joseph Merlin Gates")).getByText("1 contrat")
    ).toBeInTheDocument()
    expect(
      within(card("Joseph Merlin Gates")).getByText("1 document")
    ).toBeInTheDocument()
    expect(
      within(card("Romy Lyons")).getByText("0 contrats")
    ).toBeInTheDocument()
    expect(
      within(card("Romy Lyons")).getByText("0 documents")
    ).toBeInTheDocument()
    // Pas de numéro : une mention explicite, pas une ligne vide.
    expect(
      within(card("Dante Spencer")).getByText("Aucun numéro")
    ).toBeInTheDocument()
  })

  test("une carte est un lien vers la fiche du client", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const link = within(card("Malick Drake")).getByRole("link")
    expect(link).toHaveAttribute(
      "href",
      APP_PAGES.client("mock-client-001").path
    )
  })

  test("mobile : deux cartes par ligne, contenu en colonne centrée jusqu'à sm, trois colonnes en xl", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    // jsdom ne calcule pas le CSS : on vérifie les classes responsive posées.
    const list = screen.getByRole("list", { name: "Liste des clients" })
    expect(list).toHaveClass("grid-cols-2", "xl:grid-cols-3")

    const link = within(card("Malick Drake")).getByRole("link")
    // Sous `sm` : colonne centrée ; à partir de `sm` : la carte de la maquette, en ligne.
    expect(link).toHaveClass("flex-col", "items-center", "text-center")
    expect(link).toHaveClass("sm:flex-row", "sm:text-left")
  })

  test("mobile : la barre d'outils et ses boutons occupent toute la largeur jusqu'à sm", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const add = screen.getByRole("button", { name: "Ajouter" })
    const select = screen.getByRole("button", { name: "Sélectionner" })
    // Les deux boutons se partagent la ligne (`flex-1`), puis reprennent leur largeur de la maquette.
    for (const button of [add, select]) {
      expect(button).toHaveClass("flex-1", "sm:flex-none")
    }
    expect(add.parentElement).toHaveClass("w-full", "sm:w-auto")
    expect(
      screen.getByRole("searchbox", { name: "Rechercher un client" })
        .parentElement
    ).toHaveClass("w-full")
  })

  test("le téléphone est seul sur sa ligne ; les contrats et les documents sont sur la suivante", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const drake = within(card("Malick Drake"))
    const phoneRow = drake.getByText("555-0064").parentElement as HTMLElement
    const countsRow = drake
      .getByText("3 contrats")
      .closest("div") as HTMLElement
    expect(phoneRow).toHaveTextContent(/^555-0064$/)
    expect(phoneRow).not.toBe(countsRow)
    expect(countsRow).toHaveTextContent("3 contrats")
    expect(countsRow).toHaveTextContent("4 documents")
    expect(countsRow).not.toHaveTextContent("555-0064")
    // Une ligne sous l'autre, dans cet ordre : téléphone, puis compteurs.
    expect(
      phoneRow.compareDocumentPosition(countsRow) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  test("mobile : le « • » entre contrats et documents n'apparaît qu'à partir de sm", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const separators = within(card("Malick Drake")).getAllByText("•")
    expect(separators).toHaveLength(1)
    expect(separators[0]).toHaveClass("hidden", "sm:inline")
  })

  test("un compteur absent n'est pas affiché ; ni l'un ni l'autre : pas de ligne de compteurs", () => {
    const base = {
      id: "c-1",
      firstName: "Ada",
      lastName: "Test",
      phone: "555-0000",
      gender: "female" as const,
      isDead: false,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    }
    const props = {
      index: 0,
      selecting: false,
      selected: false,
      onToggleSelect: () => {},
    }
    const { unmount } = render(
      <ul>
        <ClientCard client={{ ...base, documentCount: 2 }} {...props} />
      </ul>
    )
    expect(screen.getByText("2 documents")).toBeInTheDocument()
    expect(screen.queryByText(/contrat/)).not.toBeInTheDocument()
    expect(screen.queryByText("•")).not.toBeInTheDocument()
    unmount()

    render(
      <ul>
        <ClientCard client={base} {...props} />
      </ul>
    )
    expect(screen.getByText("555-0000")).toBeInTheDocument()
    expect(screen.queryByText(/contrat|document/)).not.toBeInTheDocument()
  })

  test("pagination : suivante, dernière, première, avec la page dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Malick Drake")

    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }))
    await waitFor(async () => expect(shownNames()).toEqual(await pageNames(2)))
    expect(screen.getByText("Page 2 sur 3")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?page=2")

    fireEvent.click(screen.getByRole("button", { name: "Dernière page" }))
    await waitFor(() =>
      expect(screen.getByText("Page 3 sur 3")).toBeInTheDocument()
    )
    await waitFor(async () => expect(shownNames()).toEqual(await pageNames(3)))
    expect(shownNames()).toHaveLength(10)

    fireEvent.click(screen.getByRole("button", { name: "Première page" }))
    await waitFor(async () => expect(shownNames()).toEqual(await pageNames(1)))
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("« Éléments par page » change la taille et ramène en première page", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=2" })
    await screen.findByText("Page 2 sur 3")

    click(screen.getByRole("combobox", { name: "Nombre d'éléments par page" }))
    click(await screen.findByRole("option", { name: "30" }))

    await waitFor(() =>
      expect(screen.getByText("Page 1 sur 2")).toBeInTheDocument()
    )
    await waitFor(() => expect(shownNames()).toHaveLength(30))
    expect(lastQuery(onUrlUpdate)).toBe("?pageSize=30")
  })

  test("démarre à la page et à la taille de l'URL", async () => {
    renderPage({ searchParams: "?page=2&pageSize=15" })
    await waitFor(async () => expect(shownNames()).toEqual(await pageNames(2)))
    expect(screen.getByText("Page 2 sur 3")).toBeInTheDocument()
  })

  test("une page au-delà de la dernière ramène à la dernière", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=9" })

    await waitFor(async () => expect(shownNames()).toEqual(await pageNames(3)))
    expect(lastQuery(onUrlUpdate)).toBe("?page=3")
  })
})

describe("recherche", () => {
  test("filtre après une pause de frappe et ramène en première page", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=2" })
    await screen.findByText("Page 2 sur 3")

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un client" }),
      { target: { value: "drake" } }
    )

    await waitFor(() => expect(shownNames()).toEqual(["Malick Drake"]), {
      timeout: 2000,
    })
    expect(lastQuery(onUrlUpdate)).toBe("?search=drake")
  })

  test("aucun résultat : message et bouton pour effacer la recherche", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?search=zzzz" })

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "Pagination" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Effacer les filtres" }))

    expect(await screen.findByText("Malick Drake")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("")
  })
})

describe("filtre d'état", () => {
  test("le menu propose Tous, Actif et Décédé ; « Tous » par défaut", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const filter = screen.getByRole("combobox", { name: "Filtrer par état" })
    expect(filter).toHaveTextContent("Tous")

    click(filter)
    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Tous", "Actif", "Décédé"])
  })

  test("Décédé : seuls les clients décédés ; l'état est dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Malick Drake")

    await chooseState("Décédé")

    const dead = await namesWhere(true)
    await waitFor(() => expect(shownNames()).toEqual(dead))
    expect(dead.length).toBeGreaterThan(0)
    for (const name of dead) {
      expect(within(card(name)).getByText("Décédé")).toBeInTheDocument()
    }
    expect(lastQuery(onUrlUpdate)).toBe("?isDead=true")
    expect(
      screen.getByRole("combobox", { name: "Filtrer par état" })
    ).toHaveTextContent("Décédé")
    expect(screen.getByText("Page 1 sur 1")).toBeInTheDocument()
  })

  test("Actif : seuls les clients actifs ; l'état est dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Malick Drake")

    await chooseState("Actif")

    const alive = await namesWhere(false)
    await waitFor(() => expect(shownNames()).toEqual(alive))
    // Aucune pastille « Décédé » sur les cartes (le texte reste dans le menu natif caché).
    expect(
      within(
        screen.getByRole("list", { name: "Liste des clients" })
      ).queryByText("Décédé")
    ).not.toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("?isDead=false")
    // 35 clients actifs sur 40 : trois pages de 15.
    expect(screen.getByText("Page 1 sur 3")).toBeInTheDocument()
  })

  test("« Tous » retire l'état de l'URL", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?isDead=true" })
    await screen.findByText("Gadalero Makua")

    await chooseState("Tous")

    await waitFor(() => expect(shownNames()).toHaveLength(15))
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("l'état de l'URL est appliqué au chargement", async () => {
    renderPage({ searchParams: "?isDead=true" })

    const dead = await namesWhere(true)
    await waitFor(() => expect(shownNames()).toEqual(dead))
    expect(
      screen.getByRole("combobox", { name: "Filtrer par état" })
    ).toHaveTextContent("Décédé")
  })

  test("changer d'état ramène à la première page", async () => {
    const { onUrlUpdate } = renderPage({ searchParams: "?page=2" })
    await screen.findByText("Page 2 sur 3")

    await chooseState("Décédé")

    await screen.findByText("Page 1 sur 1")
    expect(lastQuery(onUrlUpdate)).toBe("?isDead=true")
  })

  test("changer d'état vide la sélection", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    expect(
      within(await screen.findByRole("toolbar")).getByText(/1\s+sélectionné/)
    ).toBeInTheDocument()

    await chooseState("Décédé")

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
  })

  test("l'état et la recherche se combinent ; sans résultat, « Effacer les filtres » efface les deux", async () => {
    const { onUrlUpdate } = renderPage({
      searchParams: "?isDead=true&search=drake",
    })

    // Malick Drake est actif : aucun client décédé ne s'appelle Drake.
    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Aucun client ne correspond à votre recherche ou à ce filtre."
      )
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Effacer les filtres" }))

    expect(await screen.findByText("Malick Drake")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("")
    expect(
      screen.getByRole("combobox", { name: "Filtrer par état" })
    ).toHaveTextContent("Tous")
  })
})

describe("ajout", () => {
  test("« Ajouter » ouvre la fenêtre ; une saisie incomplète est refusée", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    click(screen.getByRole("button", { name: "Ajouter" }))
    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Ajouter un client" })
    ).toBeInTheDocument()
    // « Personnage décédé » ne se propose qu'en modification.
    expect(
      within(dialog).queryByText("Personnage décédé")
    ).not.toBeInTheDocument()
    // L'ajout porte un médaillon d'icône à gauche du titre (pas d'avatar : il n'y a pas encore
    // de client).
    expect(
      dialog.querySelector('[data-slot="modal-icon-badge"]')
    ).not.toBeNull()
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument()

    fireEvent.submit(
      within(dialog).getByRole("button", { name: "Ajouter un client" })
    )

    expect(await screen.findByText("Saisissez le prénom.")).toBeInTheDocument()
    expect(screen.getByText("Saisissez le nom.")).toBeInTheDocument()
    expect(screen.getByText("Choisissez un genre.")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("ajoute un client : toast, fenêtre fermée, carte en tête de liste", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    click(screen.getByRole("button", { name: "Ajouter" }))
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
    expect(await screen.findByText("Zed Aaron")).toBeInTheDocument()
    expect(shownNames()[0]).toBe("Zed Aaron")
    expect(
      within(card("Zed Aaron")).getByText("0 contrats")
    ).toBeInTheDocument()
    expect(
      within(card("Zed Aaron")).getByText("0 documents")
    ).toBeInTheDocument()
    expect(screen.getByText("Page 1 sur 3")).toBeInTheDocument()
  })
})

describe("sélection et suppression", () => {
  test("« Sélectionner » : les cartes se cochent au lieu d'ouvrir la fiche, « Annuler » revient", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    expect(screen.queryAllByRole("link").length).toBeGreaterThan(0)

    click(screen.getByRole("button", { name: "Sélectionner" }))

    expect(screen.queryAllByRole("link")).toHaveLength(0)
    expect(screen.getAllByRole("checkbox")).toHaveLength(15)
    expect(screen.getByRole("button", { name: "Annuler" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    click(screen.getByRole("button", { name: "Annuler" }))

    expect(screen.queryAllByRole("checkbox")).toHaveLength(0)
    expect(screen.queryAllByRole("link").length).toBeGreaterThan(0)
    expect(
      screen.getByRole("button", { name: "Sélectionner" })
    ).toBeInTheDocument()
  })

  test("en mode sélection, « Ajouter » est remplacé par « Tout sélectionner » ; « Annuler » le rétablit", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Tout sélectionner" })
    ).not.toBeInTheDocument()

    click(screen.getByRole("button", { name: "Sélectionner" }))

    expect(
      screen.queryByRole("button", { name: "Ajouter" })
    ).not.toBeInTheDocument()
    const selectAll = screen.getByRole("button", { name: "Tout sélectionner" })
    // Comme les autres boutons de la barre : toute la largeur sous sm, sa taille ensuite.
    expect(selectAll).toHaveClass("flex-1", "sm:flex-none")

    click(screen.getByRole("button", { name: "Annuler" }))

    expect(screen.getByRole("button", { name: "Ajouter" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Tout sélectionner" })
    ).not.toBeInTheDocument()
  })

  test("« Tout sélectionner » coche la page affichée, puis devient « Tout désélectionner »", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))

    click(screen.getByRole("button", { name: "Tout sélectionner" }))

    const bar = await screen.findByRole("toolbar")
    expect(within(bar).getByText(/15\s+sélectionnés/)).toBeInTheDocument()
    for (const box of screen.getAllByRole("checkbox")) {
      expect(box).toBeChecked()
    }
    expect(
      screen.queryByRole("button", { name: "Tout sélectionner" })
    ).not.toBeInTheDocument()

    click(screen.getByRole("button", { name: "Tout désélectionner" }))

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    for (const box of screen.getAllByRole("checkbox")) {
      expect(box).not.toBeChecked()
    }
    expect(
      screen.getByRole("button", { name: "Tout sélectionner" })
    ).toBeInTheDocument()
  })

  test("décocher une carte après « Tout sélectionner » rend « Tout sélectionner »", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("button", { name: "Tout sélectionner" }))
    await screen.findByRole("button", { name: "Tout désélectionner" })

    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))

    expect(
      await screen.findByRole("button", { name: "Tout sélectionner" })
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole("toolbar")).getByText(/14\s+sélectionnés/)
    ).toBeInTheDocument()
  })

  test("« Tout sélectionner » ne coche que la page affichée (la dernière en compte 10)", async () => {
    renderPage({ searchParams: "?page=3" })
    await screen.findByText("Page 3 sur 3")
    click(screen.getByRole("button", { name: "Sélectionner" }))

    click(screen.getByRole("button", { name: "Tout sélectionner" }))

    expect(
      within(await screen.findByRole("toolbar")).getByText(/10\s+sélectionnés/)
    ).toBeInTheDocument()
  })

  test("« Tout sélectionner » puis la suppression de la sélection supprime toute la page", async () => {
    renderPage({ searchParams: "?page=3" })
    await screen.findByText("Page 3 sur 3")
    const names = await pageNames(3)
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("button", { name: "Tout sélectionner" }))

    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer 10 clients ?" })
    ).toBeInTheDocument()
    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Clients supprimés.",
      })
    )
    // Les 10 clients de la dernière page n'existent plus : la page 3 n'existe plus non plus.
    await waitFor(() =>
      expect(screen.queryByText(names[0])).not.toBeInTheDocument()
    )
  })

  test("mobile : la case de sélection est dans le coin de la carte, en ligne à partir de sm", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))

    const box = screen.getByRole("checkbox", {
      name: "Sélectionner Malick Drake",
    })
    const indicator = box.querySelector("span[aria-hidden]")
    expect(indicator).toHaveClass("absolute", "top-3", "left-3", "sm:static")
    expect(box).toHaveClass("relative", "flex-col", "sm:flex-row")
  })

  test("cocher des cartes ouvre la barre d'actions ; la suppression demande confirmation", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))

    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Romy Lyons" }))

    const bar = await screen.findByRole("toolbar")
    expect(within(bar).getByText(/2\s+sélectionnés/)).toBeInTheDocument()
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Romy Lyons" })
    ).toBeChecked()

    click(within(bar).getByRole("button", { name: "Supprimer la sélection" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer 2 clients ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Malick Drake")).toBeInTheDocument()
    expect(within(dialog).getByText("Romy Lyons")).toBeInTheDocument()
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
      expect(screen.queryByText("Malick Drake")).not.toBeInTheDocument()
    )
    expect(screen.queryByText("Romy Lyons")).not.toBeInTheDocument()
    // La sélection est terminée : fin du mode, plus de barre.
    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("button", { name: "Sélectionner" })
    ).toBeInTheDocument()
  })

  test("un client coché seul : « Supprimer ce client ? »", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))

    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce client ?" })
    ).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Client supprimé." })
    )
    await waitFor(() =>
      expect(screen.queryByText("Malick Drake")).not.toBeInTheDocument()
    )
  })

  test("annuler la confirmation ne supprime rien", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(screen.getByText("Malick Drake")).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  // Passe à la page voisine et attend sa première carte.
  async function turnPage(button: string, page: number) {
    const [first] = await pageNames(page)
    fireEvent.click(screen.getByRole("button", { name: button }))
    await screen.findByRole("checkbox", { name: `Sélectionner ${first}` })
  }
  const barCount = (count: number) =>
    within(screen.getByRole("toolbar")).findByText(
      new RegExp(`^${count}\\s+sélectionné`)
    )

  test("changer de page garde la sélection : la barre donne le total, et revenir retrouve les cartes cochées", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    expect(await screen.findByRole("toolbar")).toBeInTheDocument()

    await turnPage("Page suivante", 2)
    expect(await barCount(1)).toBeInTheDocument()
    const [other] = await pageNames(2)
    click(screen.getByRole("checkbox", { name: `Sélectionner ${other}` }))
    expect(await barCount(2)).toBeInTheDocument()

    await turnPage("Page précédente", 1)
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" })
    ).toBeChecked()
    expect(await barCount(2)).toBeInTheDocument()
  })

  test("« Tout désélectionner » ne décoche que la page affichée", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))

    await turnPage("Page suivante", 2)
    click(screen.getByRole("button", { name: "Tout sélectionner" }))
    expect(await barCount(16)).toBeInTheDocument()

    click(screen.getByRole("button", { name: "Tout désélectionner" }))
    expect(await barCount(1)).toBeInTheDocument()
  })

  test("la suppression vise les clients cochés de toutes les pages", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    await turnPage("Page suivante", 2)
    const [other] = await pageNames(2)
    click(screen.getByRole("checkbox", { name: `Sélectionner ${other}` }))

    click(
      within(screen.getByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("Malick Drake")).toBeInTheDocument()
    expect(within(dialog).getByText(other)).toBeInTheDocument()
    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Clients supprimés.",
      })
    )
    const remaining = await ClientsMock.list({ search: "Drake" })
    expect(remaining.items.map((client) => client.lastName)).not.toContain(
      "Drake"
    )
  })

  test("une recherche vide la sélection, et l'effacer ne la fait pas revenir", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    expect(await screen.findByRole("toolbar")).toBeInTheDocument()
    const search = screen.getByRole("searchbox", {
      name: "Rechercher un client",
    })

    fireEvent.change(search, { target: { value: "drake" } })
    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )

    fireEvent.change(search, { target: { value: "" } })
    await waitFor(() => expect(search).toHaveValue(""))
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    expect(
      await screen.findByRole("checkbox", {
        name: "Sélectionner Malick Drake",
      })
    ).not.toBeChecked()
  })

  test("la croix de la barre désélectionne tout", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))
    const bar = await screen.findByRole("toolbar")

    click(within(bar).getByRole("button", { name: "Désélectionner" }))

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" })
    ).not.toBeChecked()
  })
})

describe("déclaration de décès", () => {
  // Active le mode sélection et coche les clients nommés.
  async function selectClients(...names: string[]) {
    click(screen.getByRole("button", { name: "Sélectionner" }))
    for (const name of names) {
      click(screen.getByRole("checkbox", { name: `Sélectionner ${name}` }))
    }
    return within(await screen.findByRole("toolbar"))
  }

  test("la barre de sélection propose « Décès » (tête de mort) avant « Supprimer la sélection »", async () => {
    renderPage()
    await screen.findByText("Malick Drake")

    const bar = await selectClients("Malick Drake")

    const buttons = bar.getAllByRole("button").map((b) => b.textContent)
    expect(buttons).toContain("Décès")
    expect(buttons.indexOf("Décès")).toBeLessThan(
      buttons.indexOf("Supprimer la sélection")
    )
  })

  test("« Décès » ouvre la fenêtre : titre, nombre de clients, interrupteur sur OUI", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    const bar = await selectClients("Malick Drake")

    click(bar.getByRole("button", { name: "Décès" }))

    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })
    expect(within(dialog).getByText("1 client sélectionné")).toBeInTheDocument()
    expect(
      within(dialog).getByRole("switch", { name: "État du décès" })
    ).toBeChecked()
    expect(within(dialog).getByText("OUI")).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: "Annuler" })
    ).toBeInTheDocument()
    // La barre et la sélection restent pendant que la fenêtre est ouverte (la fenêtre masque le
    // reste de la page aux technologies d'assistance, d'où `hidden`).
    expect(screen.getByRole("toolbar", { hidden: true })).toBeInTheDocument()
  })

  test("Confirmer déclare le décès : toast, la carte devient « Décédé », la sélection se termine", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    const bar = await selectClients("Malick Drake")
    expect(within(card("Malick Drake")).getByText("Actif")).toBeInTheDocument()
    click(bar.getByRole("button", { name: "Décès" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })

    click(within(dialog).getByRole("button", { name: "Confirmer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Décès déclaré." })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(
      await within(card("Malick Drake")).findByText("Décédé")
    ).toBeInTheDocument()
    expect((await ClientsMock.get("mock-client-001")).isDead).toBe(true)
    // Comme après une suppression : le mode sélection se ferme.
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Sélectionner" })
    ).toBeInTheDocument()
  })

  test("l'interrupteur sur NON retire le décès", async () => {
    // Makua est décédé dans le jeu de départ ; la recherche le met sur la page.
    renderPage({ searchParams: "?search=makua" })
    await screen.findByText("Gadalero Makua")
    const bar = await selectClients("Gadalero Makua")
    expect(
      within(card("Gadalero Makua")).getByText("Décédé")
    ).toBeInTheDocument()
    click(bar.getByRole("button", { name: "Décès" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })

    click(within(dialog).getByRole("switch", { name: "État du décès" }))

    expect(within(dialog).getByText("NON")).toBeInTheDocument()
    click(within(dialog).getByRole("button", { name: "Confirmer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Décès retiré." })
    )
    expect(
      await within(card("Gadalero Makua")).findByText("Actif")
    ).toBeInTheDocument()
    expect((await ClientsMock.get("mock-client-005")).isDead).toBe(false)
  })

  test("plusieurs clients : une seule demande, le nombre dans la fenêtre", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("button", { name: "Tout sélectionner" }))
    const bar = within(await screen.findByRole("toolbar"))

    click(bar.getByRole("button", { name: "Décès" }))

    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })
    expect(
      within(dialog).getByText("15 clients sélectionnés")
    ).toBeInTheDocument()
    click(within(dialog).getByRole("button", { name: "Confirmer" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Décès déclaré." })
    )
    const { items } = await ClientsMock.list({ pageSize: 60, isDead: true })
    // Les 15 de la page, plus les cinq décédés du jeu de départ s'ils n'y étaient pas.
    expect(items.length).toBeGreaterThanOrEqual(15)
  })

  test("annuler ne modifie rien", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    const bar = await selectClients("Malick Drake")
    click(bar.getByRole("button", { name: "Décès" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect((await ClientsMock.get("mock-client-001")).isDead).toBe(false)
  })

  test("client supprimé entre-temps : toast d'erreur avec la raison, la fenêtre reste ouverte pour la liste affichée", async () => {
    renderPage()
    await screen.findByText("Malick Drake")
    const bar = await selectClients("Malick Drake")
    click(bar.getByRole("button", { name: "Décès" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Déclaration de décès",
    })
    // Un collègue supprime Drake pendant que la fenêtre est ouverte.
    await ClientsMock.remove("mock-client-001")

    click(within(dialog).getByRole("button", { name: "Confirmer" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: "Impossible d'enregistrer le décès.",
        description: "Client introuvable.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe("permissions", () => {
  test("lecture seule : ni « Ajouter » ni « Sélectionner », les cartes mènent à la fiche", async () => {
    renderPage({ abilities: READ_ONLY })
    await screen.findByText("Malick Drake")

    expect(
      screen.queryByRole("button", { name: "Ajouter" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Sélectionner" })
    ).not.toBeInTheDocument()
    expect(shownNames()).toEqual(await pageNames(1))
    expect(within(card("Malick Drake")).getByRole("link")).toBeInTheDocument()
  })

  test("modifier sans supprimer : « Décès » dans la barre, mais pas « Supprimer la sélection »", async () => {
    renderPage({ abilities: { ...READ_ONLY, canUpdate: true } })
    await screen.findByText("Malick Drake")

    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))

    const bar = within(await screen.findByRole("toolbar"))
    expect(bar.getByRole("button", { name: "Décès" })).toBeInTheDocument()
    expect(
      bar.queryByRole("button", { name: "Supprimer la sélection" })
    ).not.toBeInTheDocument()
  })

  test("supprimer sans modifier : « Supprimer la sélection » dans la barre, mais pas « Décès »", async () => {
    renderPage({ abilities: { ...READ_ONLY, canDelete: true } })
    await screen.findByText("Malick Drake")

    click(screen.getByRole("button", { name: "Sélectionner" }))
    click(screen.getByRole("checkbox", { name: "Sélectionner Malick Drake" }))

    const bar = within(await screen.findByRole("toolbar"))
    expect(
      bar.getByRole("button", { name: "Supprimer la sélection" })
    ).toBeInTheDocument()
    expect(bar.queryByRole("button", { name: "Décès" })).not.toBeInTheDocument()
  })

  test("créer sans supprimer : « Ajouter » mais pas « Sélectionner »", async () => {
    renderPage({ abilities: { ...READ_ONLY, canCreate: true } })
    await screen.findByText("Malick Drake")

    expect(screen.getByRole("button", { name: "Ajouter" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Sélectionner" })
    ).not.toBeInTheDocument()
  })
})
