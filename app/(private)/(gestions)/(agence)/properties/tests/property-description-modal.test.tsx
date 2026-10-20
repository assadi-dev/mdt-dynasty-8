import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyDescriptionModal } from "../components/modal/property-description-modal"

// Le `ModalProvider` ferme sa fenêtre quand la route change : il lit le chemin courant.
vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Opener({
  initialValue,
  onSave,
}: {
  initialValue: string
  onSave: (value: string) => void
}) {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({
          components: (
            <PropertyDescriptionModal
              initialValue={initialValue}
              onSave={onSave}
            />
          ),
          size: "lg",
          disablePointerDismissal: true,
        })
      }
    >
      Ouvrir
    </button>
  )
}

async function openModal(
  initialValue = "",
  onSave: (value: string) => void = vi.fn()
) {
  render(
    <ModalProvider>
      <Opener initialValue={initialValue} onSave={onSave} />
    </ModalProvider>
  )
  click(screen.getByRole("button", { name: "Ouvrir" }))
  return screen.findByRole("dialog")
}

const textarea = () =>
  screen.getByRole("textbox", { name: "Texte de présentation du bien" })

describe("PropertyDescriptionModal", () => {
  test("un titre, une icône, une explication et la croix de fermeture", async () => {
    const dialog = await openModal()

    expect(
      within(dialog).getByRole("heading", { name: "Texte de présentation" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Affiché sur la fiche publique du catalogue.")
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: "Fermer" })
    ).toBeInTheDocument()
  })

  test("une zone de texte de 5 lignes, sans redimensionnement, à hauteur fixe", async () => {
    await openModal()

    expect(textarea()).toHaveAttribute("rows", "5")
    expect(textarea()).toHaveClass("resize-none", "field-sizing-fixed")
    // `min-h-0` : la hauteur est celle des 5 lignes, pas un minimum de shadcn.
    expect(textarea()).toHaveClass("min-h-0")
  })

  test("la saisie est limitée à 2000 caractères", async () => {
    await openModal()

    expect(textarea()).toHaveAttribute("maxlength", "2000")
  })

  test("reprend le texte de départ", async () => {
    await openModal("Texte existant.")

    expect(textarea()).toHaveValue("Texte existant.")
  })

  test("« Valider » remet le texte à l'appelant, une seule fois, et ferme la fenêtre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("", onSave)

    fireEvent.change(textarea(), { target: { value: "Villa contemporaine." } })
    click(within(dialog).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave).toHaveBeenCalledWith("Villa contemporaine.")
  })

  test("les retours à la ligne sont gardés : Entrée n'envoie pas la fenêtre", async () => {
    const onSave = vi.fn()
    await openModal("", onSave)

    fireEvent.change(textarea(), { target: { value: "Ligne 1\nLigne 2" } })
    fireEvent.keyDown(textarea(), { key: "Enter" })

    expect(onSave).not.toHaveBeenCalled()
    expect(textarea()).toHaveValue("Ligne 1\nLigne 2")
  })

  test("« Annuler » ferme la fenêtre sans rien remettre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("Texte existant.", onSave)

    fireEvent.change(textarea(), { target: { value: "Autre texte." } })
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  test("la croix ferme la fenêtre sans rien remettre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("", onSave)

    fireEvent.change(textarea(), { target: { value: "Perdu." } })
    click(within(dialog).getByRole("button", { name: "Fermer" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  test("un clic à côté ne ferme pas la fenêtre : le texte ne se perd pas sur un faux clic", async () => {
    await openModal()
    fireEvent.change(textarea(), { target: { value: "En cours." } })

    // Le fond de la fenêtre doit exister : sinon le test ne prouverait rien.
    const backdrop = document.querySelector('[data-slot="dialog-overlay"]')
    expect(backdrop).not.toBeNull()
    click(backdrop as HTMLElement)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(textarea()).toHaveValue("En cours.")
  })
})
