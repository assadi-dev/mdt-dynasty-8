import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { DECORATOR } from "@/constants/decorator"
import { NotFound } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import type { DecoratorAbilities } from "../types/decorator"
import { useDecoratorRowActions } from "../hooks/use-decorator-row-actions"
import { useDecoratorsSelectionActions } from "../hooks/use-decorators-selection-actions"
import {
  removeDecoratorApi,
  removeDecoratorsApi,
} from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

vi.mock("../services/decorators.api", () => ({
  createDecoratorApi: vi.fn(),
  updateDecoratorApi: vi.fn(),
  updateDecoratorPhotoApi: vi.fn(),
  removeDecoratorApi: vi.fn(),
  removeDecoratorsApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ABILITIES: DecoratorAbilities = {
  canCreate: true,
  canUpdate: true,
  canUpdatePhoto: true,
  canDelete: true,
  canViewWorks: true,
  canUpdateWorks: true,
}

const removeOne = vi.mocked(removeDecoratorApi)
const removeMany = vi.mocked(removeDecoratorsApi)

const person = (
  id: string,
  firstName: string,
  lastName: string
): Decorator => ({
  id,
  firstName,
  lastName,
  phone: "555-0101",
  email: "",
  experience: "",
  averageCreationTime: "",
  decorationType: "",
  photoId: null,
  photoUrl: null,
  worksCount: 0,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})

const ROSE = person("d1", "Rose", "De Bellombre")
const ROMY = person("d2", "Romy", "Lyons")
const SEVEN = Array.from({ length: 7 }, (_, i) =>
  person(`s${i}`, `Prénom${i}`, `Nom${i}`)
)

// Un bouton par déclencheur : la ligne (`remove`) et la barre de sélection (`remove` d'une liste). Le panneau de détail
// n'a plus de pied « Supprimer » : il ne déclenche aucune suppression.
function Harness({
  selection,
  onDeleted,
}: {
  selection: Decorator[]
  onDeleted: () => void
}) {
  const row = useDecoratorRowActions({ abilities: ABILITIES })
  const bar = useDecoratorsSelectionActions({ onDeleted })
  return (
    <>
      <button onClick={() => row.remove(ROSE)}>row</button>
      <button onClick={() => bar.remove(selection)}>bar</button>
    </>
  )
}

function renderHarness(selection: Decorator[] = [ROSE, ROMY]) {
  const onDeleted = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  const forget = vi.spyOn(queryClient, "removeQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ModalProvider>
        <Harness selection={selection} onDeleted={onDeleted} />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onDeleted, invalidate, forget }
}

const dialog = () => screen.findByRole("alertdialog")
const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: DECORATOR.button.delete }))

beforeEach(() => {
  vi.resetAllMocks()
})

describe("Supprimer un décorateur (action de ligne, pied du panneau)", () => {
  test("une confirmation s'ouvre avec le nom « Prénom Nom », sans rien supprimer d'avance", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent(DECORATOR.dialog.deleteTitle)
    expect(confirmation).toHaveTextContent(DECORATOR.dialog.deleteDescription)
    expect(confirmation).toHaveTextContent("Rose De Bellombre")
    expect(removeOne).not.toHaveBeenCalled()
    expect(removeMany).not.toHaveBeenCalled()
  })

  test("confirmer appelle la route du décorateur seul, notifie, recharge la liste et oublie la fiche", async () => {
    removeOne.mockResolvedValue(undefined)
    const { invalidate, forget, onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() => expect(removeOne).toHaveBeenCalledWith("d1"))
    expect(removeMany).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: DECORATOR.success.delete,
      })
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    // Une fiche supprimée est oubliée, pas rechargée (404 inutile).
    expect(forget).toHaveBeenCalledWith({ queryKey: DECORATORS.detail("d1") })
    // Le bouton de ligne ne touche pas à la sélection de la barre.
    expect(onDeleted).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  test("un refus : toast d'erreur avec le message, la fenêtre reste ouverte", async () => {
    removeOne.mockRejectedValue(new NotFound("Décorateur introuvable."))
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.delete,
        description: "Décorateur introuvable.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("« Annuler » ferme la fenêtre sans rien supprimer", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("row"))
    await dialog()
    fireEvent.click(screen.getByRole("button", { name: /Annuler/ }))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(removeOne).not.toHaveBeenCalled()
  })
})

describe("Les réalisations effacées avec le décorateur", () => {
  test("la confirmation les annonce, pour un comme pour plusieurs", async () => {
    renderHarness([
      { ...ROSE, worksCount: 3 },
      { ...ROMY, worksCount: 2 },
    ])
    fireEvent.click(screen.getByRole("button", { name: "bar" }))
    expect(
      await screen.findByText(DECORATOR.dialog.manyWorksErased(5))
    ).toBeInTheDocument()
  })

  test("sans réalisation, aucun avertissement", async () => {
    renderHarness()
    fireEvent.click(screen.getByRole("button", { name: "bar" }))
    await screen.findByRole("alertdialog")
    expect(screen.queryByText(/effacée/)).not.toBeInTheDocument()
  })
})

describe("Supprimer plusieurs décorateurs (sélection)", () => {
  test("la confirmation donne le nombre et les noms de la sélection", async () => {
    renderHarness()
    fireEvent.click(screen.getByText("bar"))

    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 2 décorateurs ?")
    expect(confirmation).toHaveTextContent(
      DECORATOR.dialog.deleteManyDescription
    )
    expect(confirmation).toHaveTextContent("Rose De Bellombre")
    expect(confirmation).toHaveTextContent("Romy Lyons")
  })

  test("au-delà de cinq noms, « + N autres »", async () => {
    renderHarness(SEVEN)
    fireEvent.click(screen.getByText("bar"))
    const confirmation = await dialog()
    expect(confirmation).toHaveTextContent("Supprimer 7 décorateurs ?")
    expect(confirmation).toHaveTextContent("Prénom4 Nom4")
    expect(confirmation).not.toHaveTextContent("Prénom5 Nom5")
    expect(confirmation).toHaveTextContent(`+ 2 ${DECORATOR.dialog.others}`)
  })

  test("un seul décorateur sélectionné passe par la route de l'élément", async () => {
    removeOne.mockResolvedValue(undefined)
    renderHarness([ROMY])
    fireEvent.click(screen.getByText("bar"))
    expect((await dialog()).textContent).toContain(DECORATOR.dialog.deleteTitle)
    confirm()
    await waitFor(() => expect(removeOne).toHaveBeenCalledWith("d2"))
    expect(removeMany).not.toHaveBeenCalled()
  })

  test("tout réussi : une seule requête avec les ids, succès, sélection vidée, fiches oubliées", async () => {
    removeMany.mockResolvedValue({ success: ["d1", "d2"], fail: [] })
    const { onDeleted, invalidate, forget } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() => expect(removeMany).toHaveBeenCalledWith(["d1", "d2"]))
    expect(removeOne).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: DECORATOR.success.deleteMany,
      })
    )
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    expect(forget).toHaveBeenCalledWith({ queryKey: DECORATORS.detail("d1") })
    expect(forget).toHaveBeenCalledWith({ queryKey: DECORATORS.detail("d2") })
  })

  test("échec partiel : avertissement avec les raisons, liste rechargée, seules les fiches supprimées oubliées", async () => {
    removeMany.mockResolvedValue({
      success: ["d1"],
      fail: [{ id: "d2", reason: "Décorateur introuvable." }],
    })
    const { invalidate, forget } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: DECORATOR.partial.deleteMany,
        description: "Décorateur introuvable.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: DECORATORS.collection,
    })
    expect(forget).toHaveBeenCalledWith({ queryKey: DECORATORS.detail("d1") })
    expect(forget).not.toHaveBeenCalledWith({
      queryKey: DECORATORS.detail("d2"),
    })
  })

  test("rien de supprimé : toast d'erreur avec les raisons, une même raison une seule fois", async () => {
    removeMany.mockResolvedValue({
      success: [],
      fail: [
        { id: "d1", reason: "Décorateur introuvable." },
        { id: "d2", reason: "Décorateur introuvable." },
      ],
    })
    renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.deleteMany,
        description: "Décorateur introuvable.",
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, fenêtre ouverte, sélection gardée", async () => {
    removeMany.mockRejectedValue(new NotFound("Impossible."))
    const { onDeleted } = renderHarness()
    fireEvent.click(screen.getByText("bar"))
    await dialog()
    confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: DECORATOR.error.deleteMany,
        description: "Impossible.",
      })
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
