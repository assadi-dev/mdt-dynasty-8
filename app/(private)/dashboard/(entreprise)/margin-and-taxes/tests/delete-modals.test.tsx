import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { MARGIN } from "@/constants/margin"
import { TAX } from "@/constants/tax"
import { Forbidden, NotFound } from "@/core/http/http-errors"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"
import { toast } from "@/lib/toaster"

import { useMarginRowActions } from "../hooks/use-margin-row-actions"
import { useMarginsSelectionActions } from "../hooks/use-margins-selection-actions"
import { useTaxesSelectionActions } from "../hooks/use-taxes-selection-actions"
import { useTaxRowActions } from "../hooks/use-tax-row-actions"
import { removeMarginApi, removeMarginsApi } from "../services/margins.api"
import { MARGINS } from "../services/margins.queries"
import { removeTaxApi, removeTaxesApi } from "../services/taxes.api"
import { TAXES } from "../services/taxes.queries"

vi.mock("../services/margins.api", () => ({
  fetchMarginCollectionApi: vi.fn(),
  createMarginApi: vi.fn(),
  updateMarginApi: vi.fn(),
  removeMarginApi: vi.fn(),
  removeMarginsApi: vi.fn(),
}))
vi.mock("../services/taxes.api", () => ({
  fetchTaxCollectionApi: vi.fn(),
  createTaxApi: vi.fn(),
  updateTaxApi: vi.fn(),
  removeTaxApi: vi.fn(),
  removeTaxesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const removeMargin = vi.mocked(removeMarginApi)
const removeMargins = vi.mocked(removeMarginsApi)
const removeTax = vi.mocked(removeTaxApi)
const removeTaxes = vi.mocked(removeTaxesApi)

const margin = (id: string, name: string): TransactionType => ({
  id,
  name,
  value: 10,
  operator: "increase",
  commercialMode: "rental",
  zone: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})
const tax = (id: string, name: string): Tax => ({
  id,
  name,
  type: "percent",
  value: 7,
  description: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})

const LOCATION_LS = margin("m1", "Location LS")
const VENTES_LS = margin("m2", "Ventes LS")
const SALES_TAX = tax("t1", "Taxe de vente")
const LUXURY_TAX = tax("t2", "Taxe de luxe")

// Un bouton par déclencheur : l'action de ligne (`remove`, un élément) et la barre de sélection
// (`remove` d'une liste), pour les marges et pour les taxes. Les fenêtres s'ouvrent comme dans la
// page, par le ModalProvider.
function Harness({
  marginSelection,
  taxSelection,
  onDeleted,
}: {
  marginSelection: TransactionType[]
  taxSelection: Tax[]
  onDeleted: () => void
}) {
  const marginRow = useMarginRowActions()
  const marginBar = useMarginsSelectionActions({ onDone: onDeleted })
  const taxRow = useTaxRowActions()
  const taxBar = useTaxesSelectionActions({ onDeleted })
  return (
    <>
      <button onClick={() => marginRow.remove(LOCATION_LS)}>margin-row</button>
      <button onClick={() => marginBar.remove(marginSelection)}>
        margin-bar
      </button>
      <button onClick={() => taxRow.remove(SALES_TAX)}>tax-row</button>
      <button onClick={() => taxBar.remove(taxSelection)}>tax-bar</button>
    </>
  )
}

function renderHarness({
  marginSelection = [LOCATION_LS, VENTES_LS],
  taxSelection = [SALES_TAX, LUXURY_TAX],
}: { marginSelection?: TransactionType[]; taxSelection?: Tax[] } = {}) {
  const onDeleted = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness
          marginSelection={marginSelection}
          taxSelection={taxSelection}
          onDeleted={onDeleted}
        />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onDeleted, invalidate }
}

const dialog = () => screen.findByRole("alertdialog")
const confirm = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))

beforeEach(() => {
  vi.resetAllMocks()
})

describe("Supprimer une marge (action de ligne)", () => {
  test("une confirmation s'ouvre avec le nom de la marge, sans rien supprimer d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("margin-row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(MARGIN.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent("Location LS")
    expect(removeMargin).not.toHaveBeenCalled()
  })

  test("confirmer supprime par la route de l'élément, invalide la liste et notifie", async () => {
    removeMargin.mockResolvedValue(undefined)
    const { invalidate } = renderHarness()
    fireEvent.click(screen.getByText("margin-row"))
    await dialog()

    confirm(MARGIN.button.delete)
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: MARGIN.success.delete,
      })
    )
    expect(removeMargin).toHaveBeenCalledWith("m1")
    expect(removeMargins).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MARGINS.collection })
  })

  test("un échec : toast d'erreur avec le message de l'API, la fenêtre reste ouverte", async () => {
    removeMargin.mockRejectedValue(
      new NotFound("Type de transaction introuvable.")
    )
    renderHarness()
    fireEvent.click(screen.getByText("margin-row"))
    await dialog()

    confirm(MARGIN.button.delete)
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: MARGIN.error.delete,
        description: "Type de transaction introuvable.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})

describe("Supprimer des marges (barre de sélection)", () => {
  test("le nombre dans le titre, les noms, la route de la collection, et la sélection se vide", async () => {
    removeMargins.mockResolvedValue({ success: ["m1", "m2"], fail: [] })
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("margin-bar"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 2 marges ?")
    expect(confirmation).toHaveTextContent("Location LS")
    expect(confirmation).toHaveTextContent("Ventes LS")

    confirm(MARGIN.button.delete)
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(removeMargins).toHaveBeenCalledWith(["m1", "m2"])
    expect(removeMargin).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: MARGIN.success.deleteMany,
    })
  })

  test("au-delà de cinq noms : « + N autres »", async () => {
    renderHarness({
      marginSelection: Array.from({ length: 7 }, (_, i) =>
        margin(`m${i}`, `Marge ${i}`)
      ),
    })
    fireEvent.click(screen.getByText("margin-bar"))
    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(`+ 2 ${MARGIN.dialog.others}`)
    expect(confirmation).not.toHaveTextContent("Marge 6")
  })

  test("un échec partiel : avertissement avec les raisons sans doublon, la sélection se vide", async () => {
    removeMargins.mockResolvedValue({
      success: ["m1"],
      fail: [
        { id: "m2", reason: "Type de transaction introuvable." },
        { id: "m3", reason: "Type de transaction introuvable." },
      ],
    })
    const { onDeleted } = renderHarness({
      marginSelection: [LOCATION_LS, VENTES_LS, margin("m3", "Autre")],
    })
    fireEvent.click(screen.getByText("margin-bar"))
    await dialog()

    confirm(MARGIN.button.delete)
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: MARGIN.partial.deleteMany,
        description: "Type de transaction introuvable.",
      })
    )
    expect(onDeleted).toHaveBeenCalled()
  })

  test("rien de supprimé : toast d'erreur avec les raisons", async () => {
    removeMargins.mockResolvedValue({
      success: [],
      fail: [{ id: "m1", reason: "Introuvable." }],
    })
    renderHarness()
    fireEvent.click(screen.getByText("margin-bar"))
    await dialog()

    confirm(MARGIN.button.delete)
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: MARGIN.error.deleteMany,
        description: "Introuvable.",
      })
    )
  })
})

describe("Supprimer une taxe (action de ligne)", () => {
  test("une confirmation s'ouvre avec le nom de la taxe ; confirmer supprime par la route de l'élément", async () => {
    removeTax.mockResolvedValue(undefined)
    const { invalidate } = renderHarness()
    fireEvent.click(screen.getByText("tax-row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(TAX.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent("Taxe de vente")
    expect(removeTax).not.toHaveBeenCalled()

    confirm(TAX.button.delete)
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: TAX.success.delete })
    )
    expect(removeTax).toHaveBeenCalledWith("t1")
    expect(removeTaxes).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: TAXES.collection })
  })
})

describe("Supprimer des taxes (barre de sélection)", () => {
  test("le nombre dans le titre, la route de la collection, et la sélection se vide", async () => {
    removeTaxes.mockResolvedValue({ success: ["t1", "t2"], fail: [] })
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("tax-bar"))

    expect(await dialog()).toHaveTextContent("Supprimer 2 taxes ?")
    confirm(TAX.button.delete)
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(removeTaxes).toHaveBeenCalledWith(["t1", "t2"])
    expect(removeTax).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: TAX.success.deleteMany,
    })
  })

  test("une demande refusée : toast d'erreur avec le message de l'API, la sélection reste", async () => {
    removeTaxes.mockRejectedValue(new Forbidden("Interdit."))
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("tax-bar"))
    await dialog()

    confirm(TAX.button.delete)
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: TAX.error.deleteMany,
        description: "Interdit.",
      })
    )
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
