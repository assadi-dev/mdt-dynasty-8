import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { ZONE } from "@/constants/zone"
import { Conflict, NotFound } from "@/core/http/http-errors"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { toast } from "@/lib/toaster"

import { useZoneRowActions } from "../hooks/use-zone-row-actions"
import { useZonesSelectionActions } from "../hooks/use-zones-selection-actions"
import { removeZoneApi, removeZonesApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
  createZoneApi: vi.fn(),
  updateZoneApi: vi.fn(),
  removeZoneApi: vi.fn(),
  removeZonesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const removeZone = vi.mocked(removeZoneApi)
const removeZones = vi.mocked(removeZonesApi)

const zone = (
  id: string,
  name: string,
  transactionTypeCount = 0
): ZoneWithUsage => ({
  id,
  name,
  description: null,
  transactionTypeCount,
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-02T10:00:00Z"),
})

const NORD = zone("z1", "Nord")
const SUD = zone("z2", "Sud")

// Un bouton par déclencheur : l'action de ligne (`remove`, un élément) et la barre de sélection
// (`remove` d'une liste). Les fenêtres s'ouvrent comme dans la page, par le ModalProvider.
function Harness({
  selection,
  onDeleted,
}: {
  selection: ZoneWithUsage[]
  onDeleted: () => void
}) {
  const row = useZoneRowActions()
  const bar = useZonesSelectionActions({ onDeleted })
  return (
    <>
      <button onClick={() => row.remove(NORD)}>row</button>
      <button onClick={() => bar.remove(selection)}>bar</button>
    </>
  )
}

function renderHarness(selection: ZoneWithUsage[] = [NORD, SUD]) {
  const onDeleted = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness selection={selection} onDeleted={onDeleted} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onDeleted, invalidate }
}

const dialog = () => screen.findByRole("alertdialog")
const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: ZONE.button.delete }))

beforeEach(() => {
  vi.resetAllMocks()
})

describe("Supprimer un secteur (action de ligne)", () => {
  test("une confirmation s'ouvre avec le nom du secteur et dit ce que devient l'affectation, sans rien supprimer d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(ZONE.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent(ZONE.dialog.deleteDescription)
    expect(confirmation).toHaveTextContent("Nord")
    expect(removeZone).not.toHaveBeenCalled()
  })

  test("confirmer supprime par la route de l'élément, invalide la liste et notifie", async () => {
    removeZone.mockResolvedValue(undefined)
    const { invalidate } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()

    confirm()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: ZONE.success.delete,
      })
    )
    expect(removeZone).toHaveBeenCalledWith("z1")
    expect(removeZones).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
  })

  test("un échec : toast d'erreur avec le message de l'API, la fenêtre reste ouverte", async () => {
    removeZone.mockRejectedValue(new NotFound("Zone introuvable."))
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()

    confirm()
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ZONE.error.delete,
        description: "Zone introuvable.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})

describe("Supprimer des secteurs (barre de sélection)", () => {
  test("le nombre dans le titre, les noms, la route de la collection, et la sélection se vide", async () => {
    removeZones.mockResolvedValue({ success: ["z1", "z2"], fail: [] })
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 2 secteurs ?")
    expect(confirmation).toHaveTextContent(ZONE.dialog.deleteManyDescription)
    expect(confirmation).toHaveTextContent("Nord")
    expect(confirmation).toHaveTextContent("Sud")

    confirm()
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(removeZones).toHaveBeenCalledWith(["z1", "z2"])
    expect(removeZone).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: ZONE.success.deleteMany,
    })
  })

  test("un secteur qu'une marge utilise est signalé dans la liste, avant la demande ; les autres ne le sont pas", async () => {
    renderHarness([
      zone("z1", "Nord", 2),
      zone("z2", "Sud", 1),
      zone("z3", "Est"),
    ])
    fireEvent.click(screen.getByText("bar"))
    const confirmation = await dialog()
    const items = within(confirmation).getAllByRole("listitem")
    expect(items[0]).toHaveTextContent(
      `Nord · ${ZONE.margins.usedBy} 2 ${ZONE.margins.many}, ${ZONE.dialog.inUse}`
    )
    // Au singulier pour une marge.
    expect(items[1]).toHaveTextContent(
      `Sud · ${ZONE.margins.usedBy} 1 ${ZONE.margins.one}, ${ZONE.dialog.inUse}`
    )
    // Un secteur libre n'a aucune mention.
    expect(items[2]).toHaveTextContent(/^Est$/)
  })

  test("le refus de l'API pour un secteur utilisé s'affiche : en fail avec sa raison, avertissement et la liste se recharge", async () => {
    removeZones.mockResolvedValue({
      success: ["z2"],
      fail: [
        {
          id: "z1",
          reason:
            "Ce secteur est utilisé par 2 marges. Retirez-le d'abord de ces marges.",
        },
      ],
    })
    const { invalidate } = renderHarness([
      zone("z1", "Nord", 2),
      zone("z2", "Sud"),
    ])
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: ZONE.partial.deleteMany,
        description:
          "Ce secteur est utilisé par 2 marges. Retirez-le d'abord de ces marges.",
      })
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
  })

  test("un seul secteur utilisé : le Conflict de l'API devient le message du toast, la fenêtre reste ouverte", async () => {
    removeZone.mockRejectedValue(
      new Conflict(
        "Ce secteur est utilisé par 1 marge. Retirez-le d'abord de cette marge."
      )
    )
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ZONE.error.delete,
        description:
          "Ce secteur est utilisé par 1 marge. Retirez-le d'abord de cette marge.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })

  test("au-delà de cinq noms : « + N autres »", async () => {
    renderHarness(
      Array.from({ length: 7 }, (_, i) => zone(`z${i}`, `Zone ${i}`))
    )
    fireEvent.click(screen.getByText("bar"))
    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(`+ 2 ${ZONE.dialog.others}`)
    expect(confirmation).not.toHaveTextContent("Zone 6")
  })

  test("un échec partiel : avertissement avec les raisons, sans doublon", async () => {
    removeZones.mockResolvedValue({
      success: ["z1"],
      fail: [
        { id: "z2", reason: "Zone introuvable." },
        { id: "z3", reason: "Zone introuvable." },
      ],
    })
    const { invalidate } = renderHarness([NORD, SUD, zone("z3", "Est")])
    fireEvent.click(screen.getByText("bar"))
    await dialog()

    confirm()
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: ZONE.partial.deleteMany,
        description: "Zone introuvable.",
      })
    )
    // La liste se recharge toujours, même en échec partiel.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
  })

  test("rien de supprimé : toast d'erreur avec les raisons", async () => {
    removeZones.mockResolvedValue({
      success: [],
      fail: [{ id: "z1", reason: "Zone introuvable." }],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()

    confirm()
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ZONE.error.deleteMany,
        description: "Zone introuvable.",
      })
    )
  })
})
