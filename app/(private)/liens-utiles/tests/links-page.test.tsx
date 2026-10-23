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
import type { Link } from "@/features/links/dto/schema"
import { toast } from "@/lib/toaster"

import { LinksPageClient } from "../components/links-page-client"
import {
  createLinkApi,
  fetchLinkCollectionApi,
  removeLinkApi,
  removeLinksApi,
  updateLinkApi,
} from "../services/links.api"
import type { LinkAbilities } from "../types/link"

vi.mock("../services/links.api", () => ({
  fetchLinkCollectionApi: vi.fn(),
  createLinkApi: vi.fn(),
  updateLinkApi: vi.fn(),
  removeLinkApi: vi.fn(),
  removeLinksApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const api = {
  list: vi.mocked(fetchLinkCollectionApi),
  create: vi.mocked(createLinkApi),
  update: vi.mocked(updateLinkApi),
  remove: vi.mocked(removeLinkApi),
  removeMany: vi.mocked(removeLinksApi),
}

const EMPLOYEE: LinkAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canPublish: false,
  isSystem: false,
}
const DIRECTION: LinkAbilities = { ...EMPLOYEE, canPublish: true }
// L'Admin : le rôle système a tout le catalogue, et supprime tous les liens de l'agence avec la sélection.
const SYSTEM: LinkAbilities = { ...DIRECTION, isSystem: true }
const READ_ONLY: LinkAbilities = {
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  canPublish: false,
  isSystem: false,
}

const date = new Date("2026-10-23T10:00:00Z")
const agency: Link = {
  id: "agency-id",
  title: "Procédures de l'agence",
  description: "Vente, location, remise des clés : les étapes",
  url: "https://docs.dynasty8.fr/procedures",
  isPublic: true,
  isMine: false,
  createdAt: date,
  updatedAt: date,
}
const personal: Link = {
  id: "personal-id",
  title: "Carte de Los Santos",
  description: "",
  url: "https://gtamap.xyz/",
  isPublic: false,
  isMine: true,
  createdAt: date,
  updatedAt: date,
}

const personal2: Link = {
  ...personal,
  id: "personal-2-id",
  title: "Discord de l'agence",
  url: "https://discord.gg/dynasty8",
}

// Un lien de l'agence dont l'utilisateur est l'auteur.
const myAgency: Link = {
  ...agency,
  id: "my-agency-id",
  title: "Mon règlement interne",
  url: "https://docs.dynasty8.fr/reglement",
  isMine: true,
}

const page = (items: Link[], pageCount = 1) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 15,
  pageCount,
})

function renderPage(abilities: LinkAbilities = DIRECTION, searchParams = "") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : les fenêtres de la page s'ouvrent par le ModalProvider. */}
        <ModalProvider>
          <LinksPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

// Les listes, fenêtres et menus de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

const card = (title: string) =>
  screen.getByText(title).closest("li") as HTMLElement

const actionsButton = (title: string) =>
  within(card(title)).queryByRole("button", {
    name: `Actions pour ${title}`,
  })

async function openMenu(title: string) {
  click(actionsButton(title)!)
  return screen.findAllByRole("menuitem")
}

beforeEach(() => {
  vi.resetAllMocks()
  api.list.mockResolvedValue(page([agency, personal]))
})

describe("liste", () => {
  test("affiche les cartes dans l'ordre de l'API, le badge, l'adresse sans protocole et le compte", async () => {
    renderPage()

    await screen.findByText(agency.title)
    const titles = screen
      .getAllByRole("listitem")
      .map((item) => item.querySelector("a")?.textContent)
    expect(titles).toEqual([agency.title, personal.title])

    expect(within(card(agency.title)).getByText("Agence")).toBeInTheDocument()
    expect(
      within(card(personal.title)).getByText("Personnel")
    ).toBeInTheDocument()
    expect(
      within(card(agency.title)).getByText("docs.dynasty8.fr/procedures")
    ).toBeInTheDocument()
    expect(
      within(card(personal.title)).getByText("gtamap.xyz")
    ).toBeInTheDocument()
    expect(screen.getByText(agency.description)).toBeInTheDocument()
    expect(screen.getByText("2 liens")).toBeInTheDocument()
  })

  test("la carte mène au navigateur intégré", async () => {
    renderPage()

    const link = await screen.findByRole("link", { name: agency.title })
    expect(link).toHaveAttribute("href", APP_PAGES.link(agency.id).path)
  })

  test("un lien vers une page de l'application mène directement à elle, avec sa query", async () => {
    const internal: Link = {
      ...personal,
      id: "internal-id",
      title: "Appartements",
      url: "/properties?category=Appartement&order=desc&limit=25",
    }
    api.list.mockResolvedValue(page([agency, internal]))
    renderPage()

    const link = await screen.findByRole("link", { name: "Appartements" })
    expect(link).toHaveAttribute(
      "href",
      "/properties?category=Appartement&order=desc&limit=25"
    )
    // L'adresse web, elle, passe par le navigateur intégré.
    expect(screen.getByRole("link", { name: agency.title })).toHaveAttribute(
      "href",
      APP_PAGES.link(agency.id).path
    )
    expect(
      within(card("Appartements")).getByText(
        "/properties?category=Appartement&order=desc&limit=25"
      )
    ).toBeInTheDocument()
  })

  test("demande la liste par titre, de A à Z, sans filtre", async () => {
    renderPage()

    await screen.findByText(agency.title)
    expect(api.list.mock.calls[0][0]).toMatchObject({
      page: 1,
      pageSize: 15,
      orderBy: "title",
      orderDirection: "asc",
    })
  })

  test("pas de pagination quand tout tient sur une page, une pagination sinon", async () => {
    renderPage()
    await screen.findByText(agency.title)
    expect(screen.queryByText(/Page 1 sur/)).not.toBeInTheDocument()
  })

  test("plusieurs pages : le pied de liste s'affiche", async () => {
    api.list.mockResolvedValue(page([agency, personal], 3))
    renderPage()

    expect(await screen.findByText("Page 1 sur 3")).toBeInTheDocument()
  })

  test("la recherche part vers l'API après une pause de frappe, et vit dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText(agency.title)

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un lien" }),
      { target: { value: "proc" } }
    )

    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?search=proc")
    )
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "proc", page: 1 }),
        expect.anything()
      )
    )
  })

  test("aucun lien : l'état vide, sans effacer de recherche", async () => {
    api.list.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByText("Aucun lien")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Effacer les filtres" })
    ).not.toBeInTheDocument()
  })

  test("une recherche sans résultat : « Aucun résultat » et de quoi l'effacer", async () => {
    renderPage()
    await screen.findByText(agency.title)
    api.list.mockResolvedValue(page([]))

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un lien" }),
      { target: { value: "zzz" } }
    )

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    click(screen.getByRole("button", { name: "Effacer les filtres" }))
    expect(
      screen.getByRole("searchbox", { name: "Rechercher un lien" })
    ).toHaveValue("")
  })

  test("une erreur de chargement : « Réessayer » relance la requête", async () => {
    api.list.mockRejectedValueOnce(new Error("réseau"))
    renderPage()

    click(await screen.findByRole("button", { name: "Réessayer" }))
    expect(await screen.findByText(agency.title)).toBeInTheDocument()
  })
})

describe("droits", () => {
  test("« Ajouter un lien » demande link:create", async () => {
    renderPage(READ_ONLY)
    await screen.findByText(agency.title)
    expect(
      screen.queryByRole("button", { name: "Ajouter un lien" })
    ).not.toBeInTheDocument()
  })

  test("sans droit d'agir : aucun menu sur aucune carte", async () => {
    renderPage(READ_ONLY)
    await screen.findByText(agency.title)
    expect(actionsButton(agency.title)).not.toBeInTheDocument()
    expect(actionsButton(personal.title)).not.toBeInTheDocument()
  })

  test("un employé gère ses liens personnels, pas ceux de la direction", async () => {
    renderPage(EMPLOYEE)
    await screen.findByText(agency.title)
    expect(actionsButton(agency.title)).not.toBeInTheDocument()
    expect(actionsButton(personal.title)).toBeInTheDocument()
  })

  test("la direction gère aussi les liens publics", async () => {
    renderPage(DIRECTION)
    await screen.findByText(agency.title)
    expect(actionsButton(agency.title)).toBeInTheDocument()
  })

  test("le menu propose « Modifier », puis « Supprimer » en dernier", async () => {
    renderPage()
    await screen.findByText(agency.title)

    const items = await openMenu(agency.title)
    expect(items.map((item) => item.textContent)).toEqual([
      "Modifier",
      "Supprimer",
    ])
  })

  test("sans droit de suppression : le menu ne propose que « Modifier »", async () => {
    renderPage({ ...DIRECTION, canDelete: false })
    await screen.findByText(agency.title)

    const items = await openMenu(personal.title)
    expect(items.map((item) => item.textContent)).toEqual(["Modifier"])
  })
})

describe("ajout", () => {
  async function openCreate(abilities: LinkAbilities = DIRECTION) {
    renderPage(abilities)
    await screen.findByText(agency.title)
    click(screen.getByRole("button", { name: "Ajouter un lien" }))
    return screen.findByRole("dialog")
  }

  test("la fenêtre porte trois champs, dans l'ordre, et le compteur de la description", async () => {
    const dialog = await openCreate()

    expect(
      within(dialog).getByRole("heading", { name: "Ajouter un lien" })
    ).toBeInTheDocument()
    const labels = within(dialog)
      .getAllByRole("textbox")
      .map((field) => field.getAttribute("id"))
      .map((id) => dialog.querySelector(`label[for="${id}"]`)?.textContent)
    expect(labels).toEqual(["Titre*", "Description", "Lien*"])
    expect(within(dialog).getByText("0 / 50")).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/^Description/)).toHaveAttribute(
      "maxlength",
      "50"
    )

    fireEvent.change(within(dialog).getByLabelText(/^Description/), {
      target: { value: "Les étapes" },
    })
    expect(within(dialog).getByText("10 / 50")).toBeInTheDocument()
  })

  test("le switch « Public » n'est proposé qu'à qui peut publier", async () => {
    const dialog = await openCreate(DIRECTION)
    expect(
      within(dialog).getByRole("switch", { name: "Public" })
    ).toBeInTheDocument()
  })

  test("sans droit de publier : pas de switch « Public »", async () => {
    const dialog = await openCreate(EMPLOYEE)
    expect(within(dialog).queryByRole("switch")).not.toBeInTheDocument()
  })

  test("une saisie incomplète est refusée, sans appeler l'API", async () => {
    const dialog = await openCreate()

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    expect(
      await within(dialog).findByText("Saisissez le titre du lien.")
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Saisissez l'adresse du lien.")
    ).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  test.each([
    "docs.dynasty8.fr",
    "ftp://docs.dynasty8.fr",
    "https://127.0.0.1",
    "//evil.fr",
    "/api/v1/clients",
  ])("l'adresse « %s » est refusée", async (url) => {
    const dialog = await openCreate()
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Règlement" },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Lien/), {
      target: { value: url },
    })

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    expect(
      await within(dialog).findByText(
        "Adresse invalide : elle commence par https://, http:// ou / (page de l'application)."
      )
    ).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  test("un employé ajoute un lien personnel : la fenêtre se ferme, la liste est rechargée", async () => {
    api.create.mockResolvedValue(personal)
    const dialog = await openCreate(EMPLOYEE)
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Règlement" },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Lien/), {
      target: { value: "https://flashbackwl.fr/reglement" },
    })

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toEqual({
      title: "Règlement",
      description: "",
      url: "https://flashbackwl.fr/reglement",
      isPublic: false,
    })
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Lien ajouté." })
    expect(api.list.mock.calls.length).toBeGreaterThan(1)
  })

  test("la direction publie : isPublic part à vrai", async () => {
    api.create.mockResolvedValue(agency)
    const dialog = await openCreate(DIRECTION)
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Règlement" },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Lien/), {
      target: { value: "http://flashbackwl.fr/reglement" },
    })
    click(within(dialog).getByRole("switch", { name: "Public" }))

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toMatchObject({
      url: "http://flashbackwl.fr/reglement",
      isPublic: true,
    })
  })

  test("une page de l'application est acceptée telle quelle, sans vérifier la route", async () => {
    api.create.mockResolvedValue(personal)
    const dialog = await openCreate(EMPLOYEE)
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Appartements" },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Lien/), {
      target: { value: "/une-page-qui-n-existe-pas?x=1" },
    })

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    await waitFor(() => expect(api.create).toHaveBeenCalled())
    expect(api.create.mock.calls[0][0]).toMatchObject({
      url: "/une-page-qui-n-existe-pas?x=1",
    })
  })

  test("l'aide du champ « Lien » nomme les deux formes d'adresse", async () => {
    const dialog = await openCreate(EMPLOYEE)
    expect(
      within(dialog).getByText(/page de l'application \(\/properties/)
    ).toBeInTheDocument()
  })

  test("un échec garde la fenêtre ouverte et la saisie", async () => {
    api.create.mockRejectedValue(new Error("panne"))
    const dialog = await openCreate(EMPLOYEE)
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Règlement" },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Lien/), {
      target: { value: "https://flashbackwl.fr/reglement" },
    })

    click(within(dialog).getByRole("button", { name: "Ajouter le lien" }))

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/^Titre/)).toHaveValue("Règlement")
  })
})

describe("modification", () => {
  async function openEdit(title: string, abilities: LinkAbilities) {
    renderPage(abilities)
    await screen.findByText(agency.title)
    const [edit] = await openMenu(title)
    click(edit)
    return screen.findByRole("dialog")
  }

  test("reprend le lien, et n'enregistre rien tant que rien n'a changé", async () => {
    const dialog = await openEdit(agency.title, DIRECTION)

    expect(
      within(dialog).getByRole("heading", { name: "Modifier le lien" })
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/^Titre/)).toHaveValue(agency.title)
    expect(within(dialog).getByLabelText(/^Lien/)).toHaveValue(agency.url)
    expect(within(dialog).getByRole("switch", { name: "Public" })).toBeChecked()
    expect(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    ).toBeDisabled()
  })

  test("la direction enregistre, visibilité comprise", async () => {
    api.update.mockResolvedValue(agency)
    const dialog = await openEdit(agency.title, DIRECTION)
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Procédures" },
    })

    click(within(dialog).getByRole("button", { name: "Enregistrer" }))

    await waitFor(() => expect(api.update).toHaveBeenCalled())
    expect(api.update.mock.calls[0][0]).toEqual({
      id: agency.id,
      title: "Procédures",
      description: agency.description,
      url: agency.url,
      isPublic: true,
    })
  })

  test("sans droit de publier : isPublic n'est jamais envoyé (l'API le refuserait)", async () => {
    api.update.mockResolvedValue(personal)
    const dialog = await openEdit(personal.title, EMPLOYEE)
    expect(within(dialog).queryByRole("switch")).not.toBeInTheDocument()
    fireEvent.change(within(dialog).getByLabelText(/^Titre/), {
      target: { value: "Carte" },
    })

    click(within(dialog).getByRole("button", { name: "Enregistrer" }))

    await waitFor(() => expect(api.update).toHaveBeenCalled())
    const sent = api.update.mock.calls[0][0]
    expect(sent).toMatchObject({ id: personal.id, title: "Carte" })
    expect(sent).not.toHaveProperty("isPublic")
  })
})

describe("suppression", () => {
  async function openDelete(title: string) {
    renderPage()
    await screen.findByText(agency.title)
    const items = await openMenu(title)
    click(items.at(-1)!)
    return screen.findByRole("alertdialog")
  }

  test("demande confirmation, puis supprime le lien", async () => {
    api.remove.mockResolvedValue(undefined)
    const dialog = await openDelete(personal.title)

    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce lien ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText(personal.title)).toBeInTheDocument()
    expect(api.remove).not.toHaveBeenCalled()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(api.remove).toHaveBeenCalled())
    expect(api.remove.mock.calls[0][0]).toBe(personal.id)
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({ title: "Lien supprimé." })
  })

  test("un lien public le dit : il disparaît pour toute l'équipe", async () => {
    const dialog = await openDelete(agency.title)
    expect(
      within(dialog).getByText(/disparaît de la liste de toute l'équipe/)
    ).toBeInTheDocument()
  })

  test("« Annuler » ne supprime rien", async () => {
    const dialog = await openDelete(personal.title)

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(api.remove).not.toHaveBeenCalled()
  })
})

describe("filtre par type", () => {
  async function chooseType(option: string) {
    click(screen.getByRole("combobox", { name: "Filtrer par type" }))
    click(await screen.findByRole("option", { name: option }))
    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    )
  }

  const lastQuery = () => api.list.mock.calls.at(-1)?.[0]

  test("propose « Tous », « Agence » et « Personnel », « Tous » d'emblée", async () => {
    renderPage()
    await screen.findByText(agency.title)

    const menu = screen.getByRole("combobox", { name: "Filtrer par type" })
    expect(menu).toHaveTextContent("Tous")
    click(menu)
    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Tous", "Agence", "Personnel"])
  })

  test("« Agence » demande les liens publics, et le dit dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText(agency.title)
    expect(lastQuery()?.isPublic).toBeUndefined()

    await chooseType("Agence")

    await waitFor(() => expect(lastQuery()).toMatchObject({ isPublic: true }))
    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?isPublic=true")
    )
  })

  test("« Personnel » demande les liens personnels, et le dit dans l'URL", async () => {
    const { onUrlUpdate } = renderPage()
    await screen.findByText(agency.title)

    await chooseType("Personnel")

    await waitFor(() => expect(lastQuery()).toMatchObject({ isPublic: false }))
    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith("?isPublic=false")
    )
  })

  test("« Tous » retire le filtre", async () => {
    renderPage(DIRECTION, "?isPublic=false")
    await screen.findByText(agency.title)
    expect(lastQuery()).toMatchObject({ isPublic: false })

    await chooseType("Tous")

    await waitFor(() => expect(lastQuery()?.isPublic).toBeUndefined())
  })

  test("un filtre qui ne laisse rien : « Aucun résultat » et « Effacer les filtres »", async () => {
    api.list.mockResolvedValue(page([]))
    renderPage(DIRECTION, "?isPublic=true")

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    click(screen.getByRole("button", { name: "Effacer les filtres" }))
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Filtrer par type" })
      ).toHaveTextContent("Tous")
    )
  })
})

describe("sélection multiple", () => {
  beforeEach(() => {
    api.list.mockResolvedValue(page([agency, personal, personal2]))
  })

  async function startSelecting(abilities: LinkAbilities = DIRECTION) {
    renderPage(abilities)
    await screen.findByText(agency.title)
    click(screen.getByRole("button", { name: "Sélectionner" }))
  }

  test("« Sélectionner » demande link:delete", async () => {
    renderPage({ ...DIRECTION, canDelete: false })
    await screen.findByText(agency.title)
    expect(
      screen.queryByRole("button", { name: "Sélectionner" })
    ).not.toBeInTheDocument()
  })

  test("en mode sélection, « Ajouter un lien » est remplacé par « Tout sélectionner » ; « Annuler » le rétablit", async () => {
    renderPage()
    await screen.findByText(agency.title)
    expect(
      screen.getByRole("button", { name: "Ajouter un lien" })
    ).toBeInTheDocument()

    click(screen.getByRole("button", { name: "Sélectionner" }))

    expect(
      screen.queryByRole("button", { name: "Ajouter un lien" })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Tout sélectionner" })
    ).toBeInTheDocument()

    click(screen.getByRole("button", { name: "Annuler" }))

    expect(
      screen.getByRole("button", { name: "Ajouter un lien" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
  })

  test("la direction : une case sur ses liens personnels, pas sur les liens de l'agence des autres, qui sont atténués, sans case ni lien", async () => {
    await startSelecting(DIRECTION)

    const boxes = screen.getAllByRole("checkbox")
    expect(boxes.map((box) => box.getAttribute("aria-label"))).toEqual([
      `Sélectionner ${personal.title}`,
      `Sélectionner ${personal2.title}`,
    ])
    expect(
      within(card(agency.title)).queryByRole("checkbox")
    ).not.toBeInTheDocument()
    expect(card(agency.title)).toHaveAttribute(
      "title",
      "Seul l'auteur d'un lien de l'agence, ou un Admin, peut le sélectionner"
    )
    // La carte ne mène plus au navigateur intégré, et le menu « ⋮ » disparaît.
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(actionsButton(agency.title)).not.toBeInTheDocument()
    expect(actionsButton(personal.title)).not.toBeInTheDocument()
  })

  describe("liens de l'agence", () => {
    beforeEach(() => {
      api.list.mockResolvedValue(page([agency, myAgency, personal, personal2]))
    })

    const labels = () =>
      screen
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("aria-label"))

    test("leur auteur, avec link:publish, peut cocher les siens, pas ceux des autres", async () => {
      await startSelecting(DIRECTION)

      expect(labels()).toEqual([
        `Sélectionner ${myAgency.title}`,
        `Sélectionner ${personal.title}`,
        `Sélectionner ${personal2.title}`,
      ])
      expect(
        within(card(agency.title)).queryByRole("checkbox")
      ).not.toBeInTheDocument()
    })

    test("l'auteur d'un lien de l'agence qui ne peut plus publier ne le coche pas", async () => {
      await startSelecting(EMPLOYEE)

      expect(labels()).toEqual([
        `Sélectionner ${personal.title}`,
        `Sélectionner ${personal2.title}`,
      ])
    })

    test("un Admin (rôle système) coche tous les liens de l'agence, les siens ou non", async () => {
      await startSelecting(SYSTEM)

      expect(labels()).toEqual([
        `Sélectionner ${agency.title}`,
        `Sélectionner ${myAgency.title}`,
        `Sélectionner ${personal.title}`,
        `Sélectionner ${personal2.title}`,
      ])
    })

    test("« Tout sélectionner » coche ce que l'on peut supprimer : pour la direction, ses liens", async () => {
      await startSelecting(DIRECTION)

      click(screen.getByRole("button", { name: "Tout sélectionner" }))

      expect(
        within(await screen.findByRole("toolbar")).getByText(/3\s+sélectionnés/)
      ).toBeInTheDocument()
    })

    test("« Tout sélectionner » : pour un Admin, tous les liens de la page", async () => {
      await startSelecting(SYSTEM)

      click(screen.getByRole("button", { name: "Tout sélectionner" }))

      expect(
        within(await screen.findByRole("toolbar")).getByText(/4\s+sélectionnés/)
      ).toBeInTheDocument()
    })

    test("la confirmation signale les liens de l'agence : ils disparaissent pour toute l'équipe", async () => {
      api.removeMany.mockResolvedValue({
        success: [agency.id, personal.id],
        fail: [],
      })
      await startSelecting(SYSTEM)
      click(
        screen.getByRole("checkbox", { name: `Sélectionner ${agency.title}` })
      )
      click(
        screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
      )
      click(
        within(await screen.findByRole("toolbar")).getByRole("button", {
          name: "Supprimer la sélection",
        })
      )
      const dialog = await screen.findByRole("alertdialog")

      expect(
        within(dialog).getByText(
          /disparaissent aussi de la liste de toute l'équipe/
        )
      ).toBeInTheDocument()
      expect(within(dialog).getByText("Agence")).toBeInTheDocument()

      click(within(dialog).getByRole("button", { name: "Supprimer" }))

      await waitFor(() => expect(api.removeMany).toHaveBeenCalled())
      expect(api.removeMany.mock.calls[0][0]).toEqual([agency.id, personal.id])
    })

    test("des liens personnels seulement : la confirmation ne parle pas de l'équipe", async () => {
      await startSelecting(SYSTEM)
      click(
        screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
      )
      click(
        screen.getByRole("checkbox", {
          name: `Sélectionner ${personal2.title}`,
        })
      )
      click(
        within(await screen.findByRole("toolbar")).getByRole("button", {
          name: "Supprimer la sélection",
        })
      )
      const dialog = await screen.findByRole("alertdialog")

      expect(
        within(dialog).queryByText(/toute l'équipe/)
      ).not.toBeInTheDocument()
      expect(within(dialog).queryByText("Agence")).not.toBeInTheDocument()
    })
  })

  test("cocher une carte ouvre la barre d'actions avec le nombre de liens", async () => {
    await startSelecting()
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()

    click(
      screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
    )

    const bar = await screen.findByRole("toolbar")
    expect(within(bar).getByText(/1\s+sélectionné/)).toBeInTheDocument()
    expect(
      within(bar).getByRole("button", { name: "Supprimer la sélection" })
    ).toBeInTheDocument()
  })

  test("« Tout sélectionner » ne coche que ce que l'on peut supprimer : ici, les liens personnels", async () => {
    await startSelecting()

    click(screen.getByRole("button", { name: "Tout sélectionner" }))

    const bar = await screen.findByRole("toolbar")
    expect(within(bar).getByText(/2\s+sélectionnés/)).toBeInTheDocument()
    for (const box of screen.getAllByRole("checkbox")) {
      expect(box).toBeChecked()
    }
    expect(screen.getAllByRole("checkbox")).toHaveLength(2)

    click(screen.getByRole("button", { name: "Tout désélectionner" }))
    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("button", { name: "Tout sélectionner" })
    ).toBeInTheDocument()
  })

  test("sans lien personnel dans la page, « Tout sélectionner » est désactivé", async () => {
    api.list.mockResolvedValue(page([agency]))
    await startSelecting()

    expect(
      screen.getByRole("button", { name: "Tout sélectionner" })
    ).toBeDisabled()
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
  })

  test("décocher une carte après « Tout sélectionner » rend « Tout sélectionner »", async () => {
    await startSelecting()
    click(screen.getByRole("button", { name: "Tout sélectionner" }))
    await screen.findByRole("button", { name: "Tout désélectionner" })

    click(
      screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
    )

    expect(
      await screen.findByRole("button", { name: "Tout sélectionner" })
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole("toolbar")).getByText(/1\s+sélectionné/)
    ).toBeInTheDocument()
  })

  test("la suppression de la sélection demande confirmation, puis supprime les liens cochés", async () => {
    api.removeMany.mockResolvedValue({
      success: [personal.id, personal2.id],
      fail: [],
    })
    await startSelecting()
    click(screen.getByRole("button", { name: "Tout sélectionner" }))

    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer 2 liens ?" })
    ).toBeInTheDocument()
    expect(within(dialog).getByText(personal.title)).toBeInTheDocument()
    expect(within(dialog).getByText(personal2.title)).toBeInTheDocument()
    expect(within(dialog).queryByText(agency.title)).not.toBeInTheDocument()
    expect(
      within(dialog).getByText("Les liens disparaissent de votre liste.")
    ).toBeInTheDocument()
    expect(api.removeMany).not.toHaveBeenCalled()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(api.removeMany).toHaveBeenCalled())
    expect(api.removeMany.mock.calls[0][0]).toEqual([personal.id, personal2.id])
    expect(api.remove).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Liens supprimés." })
    )
    // La sélection se vide et le mode se termine.
    await waitFor(() =>
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole("button", { name: "Ajouter un lien" })
    ).toBeInTheDocument()
  })

  test("un seul lien coché passe par la suppression d'un lien", async () => {
    api.remove.mockResolvedValue(undefined)
    await startSelecting()
    click(
      screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
    )
    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ce lien ?" })
    ).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(api.remove).toHaveBeenCalled())
    expect(api.remove.mock.calls[0][0]).toBe(personal.id)
    expect(api.removeMany).not.toHaveBeenCalled()
  })

  test("un échec partiel : avertissement avec les raisons, la liste est rechargée", async () => {
    api.removeMany.mockResolvedValue({
      success: [personal.id],
      fail: [{ id: personal2.id, reason: "Lien introuvable." }],
    })
    await startSelecting()
    click(screen.getByRole("button", { name: "Tout sélectionner" }))
    click(
      within(await screen.findByRole("toolbar")).getByRole("button", {
        name: "Supprimer la sélection",
      })
    )
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: "Certains liens n'ont pas pu être supprimés.",
        description: "Lien introuvable.",
      })
    )
    expect(api.list.mock.calls.length).toBeGreaterThan(1)
  })

  test("changer de filtre vide la sélection", async () => {
    await startSelecting()
    click(
      screen.getByRole("checkbox", { name: `Sélectionner ${personal.title}` })
    )
    await screen.findByRole("toolbar")

    click(screen.getByRole("combobox", { name: "Filtrer par type" }))
    click(await screen.findByRole("option", { name: "Personnel" }))

    await waitFor(() =>
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
    )
  })
})
