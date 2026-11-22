import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { AUDIT_LOG } from "@/constants/audit-log"
import { LIST } from "@/constants/list"
import type { AuditLog, AuditLogDetail } from "@/features/audit/dto/schema"
import { DEFAULT_PRESET, presetPeriod } from "@/lib/period"

import { fetchTeamMemberCollectionApi } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.api"
import { AuditLogsPageClient } from "../components/audit-logs-page-client"
import {
  fetchAuditLogApi,
  fetchAuditLogCollectionApi,
} from "../services/audit-logs.api"
import type { AuditLogAbilities } from "../types/audit-log"

vi.mock("../services/audit-logs.api", () => ({
  fetchAuditLogCollectionApi: vi.fn(),
  fetchAuditLogApi: vi.fn(),
}))
// Le filtre « Auteur » lit l'équipe (le trombinoscope).
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.api",
  () => ({ fetchTeamMemberCollectionApi: vi.fn() })
)

const fetchCollection = vi.mocked(fetchAuditLogCollectionApi)
const fetchDetail = vi.mocked(fetchAuditLogApi)
const fetchTeam = vi.mocked(fetchTeamMemberCollectionApi)

const SYSTEM: AuditLogAbilities = { canRestore: true, canViewPrivate: true }
const PATRON: AuditLogAbilities = { canRestore: false, canViewPrivate: false }

// jsdom n'a pas de `matchMedia` : on simule l'écran (`screen.wide` : bureau, tableau ; sinon mobile, fil de cartes).
const screenState = { wide: true }
function stubMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      get matches() {
        return query === "(min-width: 48rem)" && screenState.wide
      },
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })
}

const romy = {
  id: "e1",
  firstName: "Romy",
  lastName: "Lyons",
  photoUrl: null,
  role: "Admin",
}

const team = (id: string, firstName: string, lastName: string) => ({
  id,
  firstName,
  lastName,
  phone: "",
  photoUrl: null,
  role: { id: "r1", name: "Admin", level: 0, kind: "system" as const },
})

const log = (overrides: Partial<AuditLog> = {}): AuditLog => ({
  id: "l1",
  createdAt: new Date(2026, 10, 20, 9, 58),
  action: "client.updated",
  resource: "client",
  category: "client",
  title: "Client modifié",
  summary: "Nom, Téléphone",
  target: { id: "c1", label: "Malick Drake" },
  author: romy,
  batchId: null,
  commercialMode: null,
  amount: null,
  restorable: false,
  ...overrides,
})

const updated = log()
const sale = log({
  id: "l2",
  createdAt: new Date(2026, 10, 20, 8, 30),
  action: "transaction.created",
  resource: "transaction",
  category: "sale",
  title: "Vente ajoutée",
  summary: null,
  target: { id: "t1", label: "Mitch Crown · Eli House" },
  commercialMode: "sale",
  amount: 1250000,
})
const deleted = log({
  id: "l3",
  createdAt: new Date(2026, 10, 19, 17, 5),
  action: "property.deleted",
  resource: "property",
  category: "property",
  title: "Bien supprimé",
  summary: null,
  target: { id: "p1", label: "Villa Vinewood" },
  author: null,
  restorable: true,
})

const PAGE = {
  items: [updated, sale, deleted],
  total: 3,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

const detailOf = (
  source: AuditLog,
  overrides: Partial<AuditLogDetail> = {}
): AuditLogDetail => ({
  ...source,
  kind: "updated",
  version: 1,
  changes: [],
  input: [],
  snapshot: [],
  context: {},
  ...overrides,
})

function renderPage({
  abilities = SYSTEM,
  searchParams = "",
}: { abilities?: AuditLogAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory searchParams={searchParams}>
        <ModalProvider>
          <AuditLogsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

const lastQuery = () => fetchCollection.mock.calls.at(-1)?.[0]

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Le bouton « Filtres » (son nom annonce le nombre de filtres actifs) et les listes de son panneau.
const openFilters = () =>
  fireEvent.click(
    screen.getByRole("button", {
      name: new RegExp(`^${AUDIT_LOG.filter.button}`),
    })
  )
const menu = (label: string) => screen.findByRole("combobox", { name: label })
async function openMenu(label: string) {
  const trigger = await menu(label)
  await waitFor(() => expect(trigger).toBeEnabled())
  press(trigger)
}
const pick = (name: string) => press(screen.getByRole("option", { name }))
const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent)
const applyFilters = () =>
  fireEvent.click(screen.getByRole("button", { name: AUDIT_LOG.filter.apply }))

beforeEach(() => {
  cleanup()
  vi.resetAllMocks()
  screenState.wide = true
  stubMatchMedia()
  fetchCollection.mockResolvedValue(PAGE)
  fetchTeam.mockResolvedValue({
    items: [
      team("e1", "Romy", "Lyons"),
      team("e2", "Éva", "Stone"),
      team("e3", "Hope", "Cook"),
    ],
    total: 3,
    page: 1,
    pageSize: 100,
    pageCount: 1,
  })
})

describe("AuditLogsPageClient — tableau", () => {
  test("demande la première page : la semaine en cours, les plus récentes d'abord", async () => {
    renderPage()
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })

    const week = presetPeriod(DEFAULT_PRESET, new Date())
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenCalledWith(
        {
          page: 1,
          pageSize: 15,
          search: "",
          orderBy: "createdAt",
          orderDirection: "desc",
          from: week.from,
          to: week.to,
        },
        expect.anything()
      )
    )
  })

  test("affiche chaque ligne : date, auteur et grade, action et cible, résumé, montant, étiquette, catégorie", async () => {
    renderPage()
    const table = await screen.findByRole("table", {
      name: AUDIT_LOG.table.label,
    })
    await within(table).findByText("Client modifié — Malick Drake")

    // La date en jj-mm-aaaa, l'heure dessous.
    expect(within(table).getAllByText("20-11-2026")).toHaveLength(2)
    expect(within(table).getByText("19-11-2026")).toBeInTheDocument()
    expect(within(table).getByText("09:58")).toBeInTheDocument()
    // L'auteur : « Prénom Nom » et son grade ; une action sans employé est « Système ».
    expect(within(table).getAllByText("Romy Lyons")).toHaveLength(2)
    expect(within(table).getAllByText("Admin")).toHaveLength(2)
    expect(within(table).getByText(AUDIT_LOG.system)).toBeInTheDocument()
    // L'action : le résumé des champs modifiés, le montant d'une vente, « Supprimé » d'une suppression.
    expect(within(table).getByText("Nom, Téléphone")).toBeInTheDocument()
    expect(within(table).getByText(/1\s250\s000 \$/)).toBeInTheDocument()
    // Le type d'action, en badge : une modification, un ajout, une suppression (plus d'étiquette « Supprimé » sur la ligne d'action).
    expect(within(table).getByText(AUDIT_LOG.type.updated)).toBeInTheDocument()
    expect(within(table).getByText(AUDIT_LOG.type.created)).toBeInTheDocument()
    expect(within(table).getByText(AUDIT_LOG.type.deleted)).toBeInTheDocument()
    // La catégorie, en pastille.
    expect(within(table).getByText("Ventes")).toBeInTheDocument()
    expect(within(table).getByText("Biens")).toBeInTheDocument()
  })

  test("les colonnes de badges, Type et Catégorie, sont centrées avec leur en-tête", async () => {
    renderPage()
    const table = await screen.findByRole("table", {
      name: AUDIT_LOG.table.label,
    })
    await within(table).findByText(AUDIT_LOG.type.created)

    for (const name of [AUDIT_LOG.column.type, AUDIT_LOG.column.category]) {
      expect(
        within(table).getByRole("columnheader", { name: new RegExp(name) })
      ).toHaveClass("text-center")
    }
    for (const badge of [
      within(table).getByText(AUDIT_LOG.type.created),
      within(table).getByText("Ventes"),
    ]) {
      expect(badge.closest("td")).toHaveClass("text-center")
    }
    // Les autres colonnes ne le sont pas.
    expect(
      within(table).getByRole("columnheader", { name: /Auteur/ })
    ).not.toHaveClass("text-center")
  })

  test("la Date est triée par défaut, la plus récente d'abord", async () => {
    renderPage()
    const table = await screen.findByRole("table", {
      name: AUDIT_LOG.table.label,
    })
    expect(
      within(table).getByRole("columnheader", { name: /Date/ })
    ).toHaveAttribute("aria-sort", "descending")
  })

  test("Auteur et Catégorie se masquent par « Colonnes » ; Date et Action restent", async () => {
    renderPage()
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    fireEvent.click(
      await screen.findByRole("button", { name: LIST.table.columnsLabel })
    )
    const menu = await screen.findByRole("menu")
    for (const name of [
      AUDIT_LOG.column.author,
      AUDIT_LOG.column.type,
      AUDIT_LOG.column.category,
    ]) {
      expect(within(menu).getByText(name)).toBeInTheDocument()
    }
  })

  test("l'URL pilote les filtres envoyés à l'API : auteurs, catégories, « À restaurer » et période", async () => {
    renderPage({
      searchParams:
        "?authorIds=e1,e2&categories=sale,rental&restorable=true&from=2026-11-01&to=2026-11-07",
    })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        authorIds: ["e1", "e2"],
        categories: ["sale", "rental"],
        restorable: true,
        from: "2026-11-01",
        to: "2026-11-07",
      })
    )
  })

  test("auteur et catégorie sont regroupés dans un seul bouton « Filtres » : plus de liste isolée dans la barre d'outils", async () => {
    renderPage()
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })

    expect(
      screen.getByRole("button", { name: AUDIT_LOG.filter.button })
    ).toBeInTheDocument()
    // Fermé, le panneau n'a aucune liste.
    expect(
      screen.queryByRole("combobox", { name: AUDIT_LOG.filter.author.label })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("combobox", {
        name: AUDIT_LOG.filter.category.label,
      })
    ).not.toBeInTheDocument()
  })

  test("le bouton annonce le nombre de filtres actifs : un par liste, plusieurs valeurs d'une même liste comptent pour un", async () => {
    renderPage({ searchParams: "?authorIds=e1,e2&categories=sale,rental" })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })

    expect(
      screen.getByRole("button", {
        name: new RegExp(
          `${AUDIT_LOG.filter.button}${AUDIT_LOG.filter.active(2)}`
        ),
      })
    ).toBeInTheDocument()

    cleanup()
    renderPage({ searchParams: "?categories=sale,rental" })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    expect(
      screen.getByRole("button", {
        name: new RegExp(
          `${AUDIT_LOG.filter.button}${AUDIT_LOG.filter.active(1)}`
        ),
      })
    ).toBeInTheDocument()
  })

  test("le panneau : l'auteur (l'équipe), puis la catégorie (dans l'ordre du catalogue)", async () => {
    renderPage()
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    openFilters()

    await openMenu(AUDIT_LOG.filter.author.label)
    expect(optionNames()).toEqual(["Romy Lyons", "Éva Stone", "Hope Cook"])

    await openMenu(AUDIT_LOG.filter.category.label)
    expect(optionNames()).toEqual([
      "Ventes",
      "Locations",
      "Biens",
      "Clients",
      "Compte",
      "Équipe",
      "Sécurité",
      "Paramètres",
      "Agence",
      // Le rôle système lit aussi les favoris personnels.
      "Privé",
    ])
  })

  test("le panneau : la catégorie « Privé » n'est pas proposée à un autre que le rôle système", async () => {
    renderPage({ abilities: PATRON })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    openFilters()

    await openMenu(AUDIT_LOG.filter.category.label)
    const names = optionNames()
    expect(names).toContain("Agence")
    expect(names).not.toContain("Privé")
  })

  test("cocher des auteurs et des catégories puis « Appliquer » filtre, ramène en page 1 et ferme le panneau ; rien ne part avant", async () => {
    renderPage({ searchParams: "?page=2" })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    openFilters()

    await openMenu(AUDIT_LOG.filter.author.label)
    pick("Éva Stone")
    pick("Romy Lyons")
    await openMenu(AUDIT_LOG.filter.category.label)
    // Cochées dans le désordre : l'URL garde l'ordre du catalogue.
    pick("Locations")
    pick("Ventes")
    // Un brouillon : rien ne part tant que « Appliquer » n'est pas cliqué.
    expect(lastQuery()).not.toHaveProperty("authorIds")
    expect(lastQuery()).not.toHaveProperty("categories")

    applyFilters()
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        authorIds: ["e2", "e1"],
        categories: ["sale", "rental"],
        page: 1,
      })
    )
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: AUDIT_LOG.filter.apply })
      ).not.toBeInTheDocument()
    )
  })

  test("« Réinitialiser » vide le brouillon sans l'envoyer : seul « Appliquer » enlève les filtres", async () => {
    renderPage({ searchParams: "?categories=sale&authorIds=e1" })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    openFilters()
    expect(await menu(AUDIT_LOG.filter.category.label)).toHaveTextContent(
      "Ventes"
    )

    fireEvent.click(
      screen.getByRole("button", { name: AUDIT_LOG.filter.clear })
    )
    expect(await menu(AUDIT_LOG.filter.category.label)).toHaveTextContent(
      AUDIT_LOG.filter.category.all
    )
    expect(await menu(AUDIT_LOG.filter.author.label)).toHaveTextContent(
      AUDIT_LOG.filter.author.all
    )
    // Pas encore envoyé.
    expect(lastQuery()).toMatchObject({ categories: ["sale"] })

    applyFilters()
    await waitFor(() => expect(lastQuery()).not.toHaveProperty("categories"))
    expect(lastQuery()).not.toHaveProperty("authorIds")
  })

  test("« Toute la période » n'envoie ni from ni to", async () => {
    renderPage({ searchParams: "?period=all" })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })

    await waitFor(() => expect(fetchCollection).toHaveBeenCalled())
    expect(lastQuery()).not.toHaveProperty("from")
    expect(lastQuery()).not.toHaveProperty("to")
  })

  test("« À restaurer » n'est proposé qu'au rôle système, et filtre quand on le bascule", async () => {
    renderPage({ abilities: PATRON })
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    expect(
      screen.queryByRole("button", { name: AUDIT_LOG.filter.restorable })
    ).not.toBeInTheDocument()

    cleanup()
    renderPage({ abilities: SYSTEM })
    const toggle = await screen.findByRole("button", {
      name: AUDIT_LOG.filter.restorable,
    })
    expect(toggle).toHaveAttribute("aria-pressed", "false")
    fireEvent.click(toggle)
    await waitFor(() => expect(lastQuery()).toMatchObject({ restorable: true }))
    expect(
      screen.getByRole("button", { name: AUDIT_LOG.filter.restorable })
    ).toHaveAttribute("aria-pressed", "true")
  })

  test("trier par Auteur envoie `author` à l'API", async () => {
    renderPage()
    await screen.findByRole("table", { name: AUDIT_LOG.table.label })
    fireEvent.click(
      await screen.findByRole("button", {
        name: `${LIST.table.sortBy} ${AUDIT_LOG.column.author}`,
      })
    )
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        orderBy: "author",
        orderDirection: "asc",
      })
    )
  })

  test("aucune action sur la période : le message le dit, sans bouton", async () => {
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [],
      total: 0,
      pageCount: 0,
    })
    renderPage()
    expect(await screen.findByText(AUDIT_LOG.empty.title)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: AUDIT_LOG.filter.reset })
    ).not.toBeInTheDocument()
  })

  test("aucun résultat pour une recherche : « Effacer les filtres » la vide", async () => {
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [],
      total: 0,
      pageCount: 0,
    })
    renderPage({ searchParams: "?search=zzz" })
    expect(
      await screen.findByText(AUDIT_LOG.empty.searchTitle)
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: AUDIT_LOG.filter.reset })
    )
    await waitFor(() => expect(lastQuery()).toMatchObject({ search: "" }))
  })

  test("un chargement qui échoue propose de réessayer", async () => {
    fetchCollection.mockRejectedValueOnce(new Error("boom"))
    renderPage()
    const retry = await screen.findByRole("button", { name: LIST.error.retry })
    fetchCollection.mockResolvedValue(PAGE)
    fireEvent.click(retry)
    expect(
      await screen.findByText("Client modifié — Malick Drake")
    ).toBeInTheDocument()
  })
})

describe("AuditLogsPageClient — fenêtre de détail", () => {
  test("une ligne ouvre son détail : ancienne → nouvelle valeur, blocs retirés et ajoutés, et la fiche du client", async () => {
    fetchDetail.mockResolvedValue(
      detailOf(updated, {
        changes: [
          {
            type: "value",
            field: "lastName",
            label: "Nom",
            nature: "text",
            from: "Drak",
            to: "Drake",
          },
          {
            type: "rich",
            field: "description",
            label: "Description",
            chars: { from: 12, to: 20 },
            removed: ["Deux chambres."],
            added: ["Trois chambres."],
          },
        ],
      })
    )
    renderPage()
    fireEvent.click(await screen.findByText("Client modifié — Malick Drake"))

    const dialog = await screen.findByRole("dialog")
    expect(fetchDetail).toHaveBeenCalledWith("l1", expect.anything())
    // L'en-tête : le titre, la cible et la date de l'action.
    expect(
      within(dialog).getByRole("heading", { name: "Client modifié" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Malick Drake · 20-11-2026 à 09:58")
    ).toBeInTheDocument()
    // Les deux cartes : l'auteur et la cible.
    expect(within(dialog).getByText("Romy Lyons")).toBeInTheDocument()
    // Les modifications.
    expect(
      await within(dialog).findByText("Modifications · 2")
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Drak")).toBeInTheDocument()
    expect(within(dialog).getByText("Drake")).toBeInTheDocument()
    expect(within(dialog).getByText("12 → 20 caractères")).toBeInTheDocument()
    expect(within(dialog).getByText("Deux chambres.")).toBeInTheDocument()
    expect(within(dialog).getByText("Trois chambres.")).toBeInTheDocument()
    // Le pied : l'ouverture de la fiche du client, et « Fermer ».
    expect(
      within(dialog).getByRole("link", { name: AUDIT_LOG.detail.open.client })
    ).toHaveAttribute("href", "/dashboard/clients/c1")

    // « Fermer » est aussi le nom de la croix de l'en-tête : le bouton du pied est le dernier.
    fireEvent.click(
      within(dialog)
        .getAllByRole("button", { name: AUDIT_LOG.detail.close })
        .at(-1)!
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("une suppression restaurable : la mention, l'instantané, et pas de lien vers la fiche archivée", async () => {
    fetchDetail.mockResolvedValue(
      detailOf(deleted, {
        kind: "deleted",
        snapshot: [
          {
            field: "name",
            label: "Nom",
            nature: "text",
            value: "Villa Vinewood",
          },
          {
            field: "salePrice",
            label: "Prix de vente",
            nature: "money",
            value: 900000,
          },
        ],
      })
    )
    renderPage()
    fireEvent.click(await screen.findByText("Bien supprimé — Villa Vinewood"))

    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText(AUDIT_LOG.detail.deletedNotice)
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(AUDIT_LOG.detail.snapshot)
    ).toBeInTheDocument()
    expect(within(dialog).getByText(/900\s000 \$/)).toBeInTheDocument()
    // Sans employé : « Système ».
    expect(within(dialog).getByText(AUDIT_LOG.system)).toBeInTheDocument()
    expect(
      within(dialog).queryByRole("link", {
        name: AUDIT_LOG.detail.open.property,
      })
    ).not.toBeInTheDocument()
  })

  test("une création montre la saisie", async () => {
    fetchDetail.mockResolvedValue(
      detailOf(sale, {
        kind: "created",
        input: [
          { field: "total", label: "Total", nature: "money", value: 1250000 },
        ],
        context: { commercialMode: "sale" },
      })
    )
    renderPage()
    fireEvent.click(
      await screen.findByText("Vente ajoutée — Mitch Crown · Eli House")
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText(AUDIT_LOG.detail.input)
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Total")).toBeInTheDocument()
    // Le contexte : le mode, en clair.
    expect(within(dialog).getByText("Mode")).toBeInTheDocument()
    expect(within(dialog).getByText("Vente")).toBeInTheDocument()
  })

  test("une suspension : le motif et les dates dans le contexte, « Sans fin » quand elle n'a pas de fin", async () => {
    const suspension = log({
      id: "l9",
      action: "employee.suspended",
      resource: "employee",
      category: "team",
      title: "Employé suspendu",
      summary: null,
      target: { id: "e2", label: "Dominic Weston" },
    })
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [suspension],
      total: 1,
    })
    fetchDetail.mockResolvedValue(
      detailOf(suspension, {
        kind: "event",
        context: {
          reason: "Absences répétées",
          startedAt: "2026-11-01T10:00:00.000Z",
          endedAt: null,
        },
      })
    )
    renderPage()
    fireEvent.click(
      await screen.findByText("Employé suspendu — Dominic Weston")
    )

    const dialog = await screen.findByRole("dialog")
    expect(await within(dialog).findByText("Motif")).toBeInTheDocument()
    expect(within(dialog).getByText("Absences répétées")).toBeInTheDocument()
    expect(within(dialog).getByText("Début")).toBeInTheDocument()
    expect(
      within(dialog).getByText(/^\d{2}-\d{2}-2026 à \d{2}:\d{2}$/)
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Fin")).toBeInTheDocument()
    expect(within(dialog).getByText(AUDIT_LOG.detail.noEnd)).toBeInTheDocument()
    // Une fiche d'employé n'a pas de page de détail à ouvrir depuis le journal.
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument()
  })

  test("un rôle supprimé : l'instantané avec les permissions en clair, les membres touchés et le rôle de reprise, sans lien", async () => {
    const deletion = log({
      id: "l10",
      action: "role.deleted",
      resource: "role",
      category: "security",
      title: "Rôle supprimé",
      summary: null,
      target: { id: "r1", label: "Stagiaire" },
    })
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [deletion],
      total: 1,
    })
    fetchDetail.mockResolvedValue(
      detailOf(deletion, {
        kind: "deleted",
        snapshot: [
          { field: "name", label: "Nom", nature: "text", value: "Stagiaire" },
          {
            field: "permissions",
            label: "Permissions",
            nature: "list",
            value: [
              { id: "client:read", name: "Clients › Voir" },
              { id: "zone:*", name: "Zones › Contrôle total" },
            ],
          },
        ],
        context: { memberCount: 2, reassignedTo: "Employé" },
      })
    )
    renderPage()
    fireEvent.click(await screen.findByText("Rôle supprimé — Stagiaire"))

    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText("Clients › Voir, Zones › Contrôle total")
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Membres concernés")).toBeInTheDocument()
    expect(within(dialog).getByText("2")).toBeInTheDocument()
    expect(within(dialog).getByText("Repris par le rôle")).toBeInTheDocument()
    expect(within(dialog).getByText("Employé")).toBeInTheDocument()
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument()
  })

  test("un secteur supprimé : l'instantané et le nombre d'employés désaffectés, dans la catégorie « Paramètres »", async () => {
    const deletion = log({
      id: "l11",
      action: "zone.deleted",
      resource: "zone",
      category: "settings",
      title: "Secteur supprimé",
      summary: null,
      target: { id: "z1", label: "Vinewood" },
    })
    fetchCollection.mockResolvedValue({
      ...PAGE,
      items: [deletion],
      total: 1,
    })
    fetchDetail.mockResolvedValue(
      detailOf(deletion, {
        kind: "deleted",
        snapshot: [
          { field: "name", label: "Nom", nature: "text", value: "Vinewood" },
        ],
        context: { employeeCount: 3 },
      })
    )
    renderPage()
    fireEvent.click(await screen.findByText("Secteur supprimé — Vinewood"))

    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText("Employés désaffectés")
    ).toBeInTheDocument()
    expect(within(dialog).getByText("3")).toBeInTheDocument()
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument()
  })

  test("un favori personnel : la catégorie « Privé » et la portée « Lien personnel » dans le contexte", async () => {
    const created = log({
      id: "l12",
      action: "link.created",
      resource: "link",
      category: "private",
      title: "Lien ajouté",
      summary: null,
      target: { id: "k1", label: "Mon favori" },
    })
    fetchCollection.mockResolvedValue({ ...PAGE, items: [created], total: 1 })
    fetchDetail.mockResolvedValue(
      detailOf(created, {
        kind: "created",
        input: [
          {
            field: "title",
            label: "Titre",
            nature: "text",
            value: "Mon favori",
          },
        ],
        context: { linkScope: "personal" },
      })
    )
    renderPage()
    expect(await screen.findByText("Privé")).toBeInTheDocument()
    fireEvent.click(await screen.findByText("Lien ajouté — Mon favori"))

    const dialog = await screen.findByRole("dialog")
    expect(await within(dialog).findByText("Portée")).toBeInTheDocument()
    expect(within(dialog).getByText("Lien personnel")).toBeInTheDocument()
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument()
  })

  test("un détail qui ne charge pas propose de réessayer, sans fermer la fenêtre", async () => {
    fetchDetail.mockRejectedValueOnce(new Error("boom"))
    renderPage()
    fireEvent.click(await screen.findByText("Client modifié — Malick Drake"))

    const dialog = await screen.findByRole("dialog")
    expect(
      await within(dialog).findByText(AUDIT_LOG.detail.error)
    ).toBeInTheDocument()

    fetchDetail.mockResolvedValue(
      detailOf(updated, { context: { temporary: true } })
    )
    fireEvent.click(
      within(dialog).getByRole("button", { name: AUDIT_LOG.detail.retry })
    )
    expect(
      await within(dialog).findByText("Mot de passe temporaire")
    ).toBeInTheDocument()
    expect(within(dialog).getByText("Oui")).toBeInTheDocument()
  })
})

describe("AuditLogsPageClient — mobile", () => {
  beforeEach(() => {
    screenState.wide = false
  })

  test("sous `md`, un fil de cartes remplace le tableau : l'auteur est sous le titre, un appui ouvre le détail", async () => {
    fetchDetail.mockResolvedValue(detailOf(updated))
    renderPage()

    expect(
      await screen.findByText("Client modifié — Malick Drake")
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("table", { name: AUDIT_LOG.table.label })
    ).not.toBeInTheDocument()
    expect(screen.getAllByText("Romy Lyons").length).toBeGreaterThan(0)
    // La recherche et les filtres restent au-dessus du fil.
    expect(
      screen.getByRole("searchbox", { name: AUDIT_LOG.search.label })
    ).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByText("Client modifié — Malick Drake"))
    })
    expect(await screen.findByRole("dialog")).toBeInTheDocument()
    expect(fetchDetail).toHaveBeenCalledWith("l1", expect.anything())
  })

  test("le fil a sa pagination, comme le tableau", async () => {
    fetchCollection.mockResolvedValue({ ...PAGE, total: 40, pageCount: 3 })
    renderPage()
    await screen.findByText("Client modifié — Malick Drake")

    fireEvent.click(screen.getByRole("button", { name: LIST.pagination.next }))
    await waitFor(() => expect(lastQuery()).toMatchObject({ page: 2 }))
  })
})
