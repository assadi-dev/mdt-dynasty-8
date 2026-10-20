import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { PROPERTY } from "@/constants/property"
import { useModalController } from "@/hooks/use-modal-controller"

import { SavingPropertyModal } from "../components/modal/saving-property-modal"

vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))

const T = PROPERTY.saving

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: Element) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Comme le formulaire : il ouvre la fenêtre d'attente, puis la ferme quand l'ajout est fini.
function Page({ isEditing = false }: { isEditing?: boolean }) {
  const { open, close } = useModalController()
  return (
    <>
      <button
        type="button"
        onClick={() =>
          open({
            components: <SavingPropertyModal isEditing={isEditing} />,
            role: "alertdialog",
            disablePointerDismissal: true,
          })
        }
      >
        ouvrir
      </button>
      <button type="button" onClick={close}>
        fin-de-l-ajout
      </button>
    </>
  )
}

async function openModal(isEditing = false) {
  render(
    <ModalProvider>
      <Page isEditing={isEditing} />
    </ModalProvider>
  )
  click(screen.getByRole("button", { name: "ouvrir" }))
  return screen.findByRole("alertdialog", { name: T.title })
}

describe("SavingPropertyModal", () => {
  test("annonce l'enregistrement : titre, description et un spinner qui tourne avec son texte", async () => {
    const dialog = await openModal()

    expect(dialog).toHaveAccessibleDescription(T.description)
    const status = screen.getByRole("status")
    expect(status).toHaveTextContent(T.status)
    // `LoaderSpinner` : l'icône qui tourne, décorative (le texte dit déjà ce qui se passe).
    const spinner = status.querySelector("svg")
    expect(spinner).toHaveClass("animate-spin")
    expect(spinner).toHaveAttribute("aria-hidden", "true")
  })

  test("à la modification d'un bien, la description parle de mise à jour", async () => {
    const dialog = await openModal(true)
    expect(dialog).toHaveAccessibleDescription(T.descriptionUpdate)
    expect(dialog).not.toHaveAccessibleDescription(T.description)
  })

  test("aucun moyen de la fermer : ni croix, ni bouton", async () => {
    const dialog = await openModal()
    expect(dialog.querySelector("button")).toBeNull()
  })

  test("ni Échap ni un clic à côté ne la ferment", async () => {
    const dialog = await openModal()

    fireEvent.keyDown(dialog, { key: "Escape" })
    click(document.body)
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(
      screen.getByRole("alertdialog", { name: T.title })
    ).toBeInTheDocument()
  })

  test("elle se ferme quand la page la ferme, à la fin de l'ajout : le verrou ne la retient pas", async () => {
    await openModal()

    // La fenêtre ouverte masque le reste de la page aux technologies d'assistance.
    click(screen.getByRole("button", { name: "fin-de-l-ajout", hidden: true }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })
})
