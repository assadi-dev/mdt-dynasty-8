import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import type {
  ActivityPage,
  ActivitySummary,
  AuditLog,
} from "@/features/audit/dto/schema"

const listActivitiesAction = vi.hoisted(() => vi.fn())
const getActivitySummaryAction = vi.hoisted(() => vi.fn())

vi.mock("../services/activities-action", () => ({
  listActivitiesAction,
  getActivitySummaryAction,
}))

import { ActivitiesPanel } from "../components/activities/activities-panel"

// Une ligne du journal en vue : le titre et la cible, que le fil réunit en « Titre — Cible ».
function activity(
  id: string,
  title: string,
  target: string | null,
  overrides: Partial<AuditLog> = {}
): AuditLog {
  return {
    id,
    createdAt: new Date(),
    action: "transaction.created",
    resource: "transaction",
    category: "sale",
    title,
    summary: null,
    target: { id: null, label: target },
    author: null,
    batchId: null,
    commercialMode: "sale",
    amount: 1_250_000,
    restorable: false,
    ...overrides,
  }
}

const FIRST = [
  activity("1", "Vente conclue", "Villa Vespucci Beach"),
  activity("2", "Connexion au back-office", null, {
    action: "account.sign-in",
    resource: "account",
    category: "account",
    commercialMode: null,
    amount: null,
  }),
]
const SECOND = [
  activity("3", "Location signée", "Loft Vinewood Hills", {
    category: "rental",
    commercialMode: "rental",
    amount: 12_500,
  }),
]

const summary: ActivitySummary = {
  period: "30d",
  kpis: [
    { key: "sales", value: 6, delta: 2 },
    { key: "rentals", value: 11, delta: 0 },
    { key: "properties", value: 4, delta: -1 },
    { key: "clients", value: 18, delta: 3 },
  ],
}

function pages(): Record<number, ActivityPage> {
  return {
    0: { items: FIRST, total: 3, nextOffset: 2 },
    2: { items: SECOND, total: 3, nextOffset: null },
  }
}

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ActivitiesPanel userId="user-id" />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  getActivitySummaryAction.mockResolvedValue(summary)
  listActivitiesAction.mockImplementation(
    async ({ offset }: { offset: number }) => pages()[offset]
  )
})

test("charge les indicateurs et le journal, groupés par jour", async () => {
  renderPanel()

  expect(
    await screen.findByText("Vente conclue — Villa Vespucci Beach")
  ).toBeInTheDocument()
  expect(
    screen.getByRole("heading", { name: "Aujourd'hui" })
  ).toBeInTheDocument()

  const kpis = screen.getByRole("list", { name: "Indicateurs d'activité" })
  expect(kpis).toHaveTextContent("Ventes conclues")
  expect(kpis).toHaveTextContent("+2 vs période précédente")
  expect(kpis).toHaveTextContent("= période précédente")
  expect(kpis).toHaveTextContent("−1 vs période précédente")

  expect(getActivitySummaryAction).toHaveBeenCalledWith({ period: "30d" })
  expect(listActivitiesAction).toHaveBeenCalledWith({
    type: "all",
    search: "",
    period: "30d",
    offset: 0,
  })
  expect(screen.getByText("30 derniers jours")).toBeInTheDocument()
})

test("affiche le montant d'une vente, pas celui d'une action de compte", async () => {
  renderPanel()
  await screen.findByText("Vente conclue — Villa Vespucci Beach")
  expect(screen.getAllByText(/1\s250\s000\s\$/)).toHaveLength(1)
})

test("« Charger plus » ajoute la page suivante puis disparaît à la dernière", async () => {
  renderPanel()
  expect(
    await screen.findByText("2 activités affichées sur 3")
  ).toBeInTheDocument()

  fireEvent.click(screen.getByRole("button", { name: "Charger plus" }))

  expect(
    await screen.findByText("Location signée — Loft Vinewood Hills")
  ).toBeInTheDocument()
  expect(screen.getByText("3 activités affichées sur 3")).toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: "Charger plus" })
  ).not.toBeInTheDocument()
  expect(listActivitiesAction).toHaveBeenLastCalledWith(
    expect.objectContaining({ offset: 2 })
  )
})

test("une puce de catégorie relance la requête avec ce type", async () => {
  renderPanel()
  await screen.findByText("Vente conclue — Villa Vespucci Beach")
  const all = screen.getByRole("button", { name: "Tout" })
  expect(all).toHaveAttribute("aria-pressed", "true")

  fireEvent.click(screen.getByRole("button", { name: "Locations" }))

  await waitFor(() =>
    expect(listActivitiesAction).toHaveBeenCalledWith(
      expect.objectContaining({ type: "rental", offset: 0 })
    )
  )
  expect(screen.getByRole("button", { name: "Locations" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  expect(all).toHaveAttribute("aria-pressed", "false")
})

test("la recherche part après une courte pause, sans les espaces autour", async () => {
  renderPanel()
  await screen.findByText("Vente conclue — Villa Vespucci Beach")
  listActivitiesAction.mockClear()

  fireEvent.change(screen.getByLabelText("Rechercher dans le journal"), {
    target: { value: "  villa " },
  })
  // Pas de requête par touche : rien tout de suite.
  expect(listActivitiesAction).not.toHaveBeenCalled()

  await waitFor(() =>
    expect(listActivitiesAction).toHaveBeenCalledWith(
      expect.objectContaining({ search: "villa" })
    )
  )
})

test("aucun résultat : message, sans pied de liste", async () => {
  listActivitiesAction.mockResolvedValue({
    items: [],
    total: 0,
    nextOffset: null,
  })
  renderPanel()

  expect(
    await screen.findByText("Aucune activité ne correspond à ces filtres.")
  ).toBeInTheDocument()
  expect(
    screen.queryByText(/activités? affichées? sur/)
  ).not.toBeInTheDocument()
})

test("échec du chargement : alerte et bouton Réessayer", async () => {
  listActivitiesAction.mockRejectedValueOnce(new Error("réseau"))
  renderPanel()

  const alerts = await screen.findAllByRole("alert")
  expect(
    alerts.some((alert) =>
      /Impossible de charger/.test(alert.textContent ?? "")
    )
  ).toBe(true)

  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))
  expect(
    await screen.findByText("Vente conclue — Villa Vespucci Beach")
  ).toBeInTheDocument()
})

test("indicateurs indisponibles : message, le journal reste affiché", async () => {
  getActivitySummaryAction.mockRejectedValue(new Error("réseau"))
  renderPanel()

  expect(
    await screen.findByText("Les indicateurs sont momentanément indisponibles.")
  ).toBeInTheDocument()
  expect(
    await screen.findByText("Vente conclue — Villa Vespucci Beach")
  ).toBeInTheDocument()
})
