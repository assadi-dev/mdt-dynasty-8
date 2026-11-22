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

const SYSTEM: AuditLogAbilities = { canRestore: true }
const PATRON: AuditLogAbilities = { canRestore: false }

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

beforeEach(() => {
  cleanup()
  vi.resetAllMocks()
  screenState.wide = true
  stubMatchMedia()
  fetchCollection.mockResolvedValue(PAGE)
  fetchTeam.mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    pageSize: 100,
    pageCount: 0,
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
