import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { MARGIN } from "@/constants/margin"
import { Forbidden } from "@/core/http/http-errors"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { toast } from "@/lib/toaster"

import { MarginForm } from "../components/form/margin-form"
import { createMarginApi, updateMarginApi } from "../services/margins.api"
import { fetchZoneCollectionApi } from "../services/zones.api"

vi.mock("../services/margins.api", () => ({
  fetchMarginCollectionApi: vi.fn(),
  createMarginApi: vi.fn(),
  updateMarginApi: vi.fn(),
  removeMarginApi: vi.fn(),
  removeMarginsApi: vi.fn(),
}))
vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
  createZoneApi: vi.fn(),
  updateZoneApi: vi.fn(),
  removeZoneApi: vi.fn(),
  removeZonesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createMarginApi)
const updateApi = vi.mocked(updateMarginApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const zone = (id: string, name: string): ZoneWithUsage => ({
  id,
  name,
  description: null,
  transactionTypeCount: 0,
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-01T10:00:00Z"),
})
const ZONES = [zone("zone-nord", "Nord"), zone("zone-sud", "Sud")]

const MARGIN_ROW: TransactionType = {
  id: "m1",
  name: "Location LS",
  value: 10,
  operator: "increase",
  commercialMode: "rental",
  zone: { id: "zone-nord", name: "Nord" },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function renderForm(margin?: TransactionType) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    // Le hook des secteurs réessaie une panne (3 fois) mais pas un refus : un délai nul garde le test rapide.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MarginForm margin={margin} onSuccess={onSuccess} />
    </QueryClientProvider>
  )
  return { onSuccess }
}

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

const nameField = () =>
  screen.getByRole("textbox", { name: new RegExp(`^${MARGIN.form.name}`) })
const zoneField = () =>
  screen.findByRole("combobox", { name: new RegExp(`^${MARGIN.form.zone}`) })
const submit = (name: string) =>
  screen.getByRole("button", { name: new RegExp(name) })

async function chooseZone(label: string) {
  const field = await zoneField()
  // Les secteurs chargent : le champ est éteint tant qu'ils n'sont pas là.
  await waitFor(() => expect(field).not.toBeDisabled())
  press(field)
  press(await screen.findByRole("option", { name: label }))
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchZones.mockResolvedValue({
    items: ZONES,
    total: 2,
    page: 1,
    pageSize: 100,
    pageCount: 1,
  })
})

describe("MarginForm — le secteur (facultatif)", () => {
  test("ajout : le champ propose « Aucun secteur » puis chaque secteur, et le secteur choisi part avec la marge", async () => {
    createApi.mockResolvedValue(MARGIN_ROW)
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Location LS" } })
    await chooseZone("Sud")
    fireEvent.click(
      screen.getByRole("radio", {
        name: new RegExp(MARGIN.commercialMode.rental),
      })
    )
    fireEvent.click(
      screen.getByRole("radio", { name: new RegExp(MARGIN.operator.increase) })
    )
    fireEvent.change(
      screen.getByRole("textbox", {
        name: new RegExp(`^${MARGIN.form.value}`),
      }),
      { target: { value: "10" } }
    )
    fireEvent.click(submit(MARGIN.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({
      name: "Location LS",
      commercialMode: "rental",
      operator: "increase",
      value: 10,
      zoneId: "zone-sud",
    })
  })

  test("ajout sans secteur : `zoneId: null` part, le secteur est facultatif", async () => {
    createApi.mockResolvedValue({ ...MARGIN_ROW, zone: null })
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Location LS" } })
    await zoneField()
    fireEvent.click(
      screen.getByRole("radio", {
        name: new RegExp(MARGIN.commercialMode.rental),
      })
    )
    fireEvent.click(
      screen.getByRole("radio", { name: new RegExp(MARGIN.operator.increase) })
    )
    fireEvent.change(
      screen.getByRole("textbox", {
        name: new RegExp(`^${MARGIN.form.value}`),
      }),
      { target: { value: "10" } }
    )
    fireEvent.click(submit(MARGIN.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({ zoneId: null })
  })

  test("modification : le champ reprend le secteur de la marge", async () => {
    renderForm(MARGIN_ROW)
    const field = await zoneField()
    await waitFor(() => expect(field).toHaveTextContent("Nord"))
    // Rien n'a changé : « Enregistrer » reste éteint.
    expect(submit(MARGIN.button.submitUpdate)).toBeDisabled()
  })

  test("modification : choisir un autre secteur l'envoie", async () => {
    updateApi.mockResolvedValue({
      ...MARGIN_ROW,
      zone: { id: "zone-sud", name: "Sud" },
    })
    const { onSuccess } = renderForm(MARGIN_ROW)

    await chooseZone("Sud")
    fireEvent.click(submit(MARGIN.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith(
      "m1",
      expect.objectContaining({ zoneId: "zone-sud" })
    )
    expect(toast.success).toHaveBeenCalledWith({ title: MARGIN.success.update })
  })

  test("modification : « Aucun secteur » détache la marge (`zoneId: null`)", async () => {
    updateApi.mockResolvedValue({ ...MARGIN_ROW, zone: null })
    const { onSuccess } = renderForm(MARGIN_ROW)

    await chooseZone(MARGIN.form.zoneEmpty)
    fireEvent.click(submit(MARGIN.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith(
      "m1",
      expect.objectContaining({ zoneId: null })
    )
  })

  test("le secteur de la marge reste un choix même si la liste ne le contient pas", async () => {
    fetchZones.mockResolvedValue({
      items: [zone("zone-sud", "Sud")],
      total: 1,
      page: 1,
      pageSize: 100,
      pageCount: 1,
    })
    renderForm(MARGIN_ROW)
    const field = await zoneField()
    await waitFor(() => expect(field).toHaveTextContent("Nord"))
  })

  test("sans le droit de lire les secteurs : pas de champ, et le secteur n'est pas envoyé (la marge garde le sien)", async () => {
    fetchZones.mockRejectedValue(new Forbidden("Interdit."))
    updateApi.mockResolvedValue(MARGIN_ROW)
    const { onSuccess } = renderForm(MARGIN_ROW)

    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", {
          name: new RegExp(`^${MARGIN.form.zone}`),
        })
      ).not.toBeInTheDocument()
    )
    // Ni champ, ni message d'erreur : un refus n'est pas une panne.
    expect(
      screen.queryByText(MARGIN.form.zoneLoadError)
    ).not.toBeInTheDocument()

    fireEvent.change(nameField(), { target: { value: "Location LS 2" } })
    fireEvent.click(submit(MARGIN.button.submitUpdate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi.mock.calls[0][1]).not.toHaveProperty("zoneId")
    expect(updateApi.mock.calls[0][1]).toMatchObject({ name: "Location LS 2" })
  })

  test("les secteurs ne chargent pas : un message le dit, la marge reste modifiable sans toucher à son secteur", async () => {
    fetchZones.mockRejectedValue(new Error("boom"))
    updateApi.mockResolvedValue(MARGIN_ROW)
    const { onSuccess } = renderForm(MARGIN_ROW)

    expect(
      await screen.findByText(MARGIN.form.zoneLoadError)
    ).toBeInTheDocument()
    fireEvent.change(nameField(), { target: { value: "Location LS 2" } })
    fireEvent.click(submit(MARGIN.button.submitUpdate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi.mock.calls[0][1]).not.toHaveProperty("zoneId")
  })

  test("le champ « Secteur » n'est pas obligatoire : ni astérisque, ni erreur à l'envoi sans secteur", async () => {
    renderForm()
    const field = await zoneField()
    expect(field).not.toHaveAttribute("aria-required", "true")
    fireEvent.click(submit(MARGIN.button.submitCreate))
    // Les champs obligatoires se plaignent, pas le secteur.
    await screen.findByText("Saisissez le nom du type.")
    expect(
      within(document.body).queryByText(/secteur introuvable/i)
    ).not.toBeInTheDocument()
  })
})
