import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { writeRichText } from "@/components/shared/RichText/tests/write-rich-text"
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

// L'éditeur se monte juste après la fenêtre (`immediatelyRender: false`) : on attend sa zone de saisie.
const editorField = () =>
  screen.findByRole("textbox", { name: "Texte de présentation du bien" })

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

  test("un éditeur de texte riche : zone de saisie, barre de mise en forme, aide Markdown", async () => {
    const dialog = await openModal()

    expect(await editorField()).toHaveAttribute("contenteditable", "true")
    expect(
      within(dialog).getByRole("toolbar", { name: "Mise en forme" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: "Gras" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Le Markdown est accepté, saisi ou collé.")
    ).toBeInTheDocument()
  })

  test("la zone de saisie est haute (18 rem au moins), pas les 7 rem du composant par défaut", async () => {
    await openModal()

    const field = await editorField()
    expect(field).toHaveClass("min-h-72")
    expect(field).not.toHaveClass("min-h-28")
  })

  test("aucune limite de longueur : pas de compteur, « Valider » accepte un très long texte", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("", onSave)
    const field = await editorField()

    await writeRichText(field, "a".repeat(5000))

    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(field).not.toHaveAttribute("aria-invalid")
    expect(
      within(dialog).getByRole("button", { name: "Valider" })
    ).toBeEnabled()
    click(within(dialog).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).toHaveBeenCalledWith("a".repeat(5000))
  })

  test("« Effacer le contenu » vide le brouillon ; « Valider » remet alors un texte vide", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("## Salon\n\nUn **grand** séjour.", onSave)
    const field = await editorField()
    await waitFor(() => expect(field).toHaveTextContent("Un grand séjour."))

    click(within(dialog).getByRole("button", { name: "Effacer le contenu" }))

    await waitFor(() => expect(field.textContent).toBe(""))
    click(within(dialog).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).toHaveBeenCalledWith("")
  })

  test("« Effacer le contenu » ne touche pas au formulaire tant qu'on n'a pas validé : « Annuler » garde le texte de départ", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("Texte existant.", onSave)
    await editorField()

    click(within(dialog).getByRole("button", { name: "Effacer le contenu" }))
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  test("reprend le Markdown de départ, mis en forme", async () => {
    await openModal("## Salon\n\nUn **grand** séjour.")

    const field = await editorField()
    await waitFor(() =>
      expect(field.querySelector("h2")).toHaveTextContent("Salon")
    )
    expect(field.querySelector("strong")).toHaveTextContent("grand")
  })

  test("« Valider » remet le Markdown à l'appelant, une seule fois, et ferme la fenêtre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("", onSave)

    await writeRichText(
      await editorField(),
      "## Villa\n\nUne villa **contemporaine**.\n\n- terrasse\n- garage"
    )
    click(within(dialog).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave).toHaveBeenCalledWith(
      "## Villa\n\nUne villa **contemporaine**.\n\n- terrasse\n- garage"
    )
  })

  test("« Valider » sans avoir rien modifié rend le texte de départ tel quel", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("Texte   existant.", onSave)
    await editorField()

    click(within(dialog).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).toHaveBeenCalledWith("Texte   existant.")
  })

  test("Entrée ouvre un nouveau paragraphe : elle n'envoie pas la fenêtre", async () => {
    const onSave = vi.fn()
    await openModal("", onSave)
    const field = await editorField()
    await writeRichText(field, "Ligne 1")

    fireEvent.keyDown(field, { key: "Enter" })

    await waitFor(() => expect(field.querySelectorAll("p")).toHaveLength(2))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  test("« Annuler » ferme la fenêtre sans rien remettre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("Texte existant.", onSave)

    await writeRichText(await editorField(), "Autre texte.")
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  test("la croix ferme la fenêtre sans rien remettre", async () => {
    const onSave = vi.fn()
    const dialog = await openModal("", onSave)

    await writeRichText(await editorField(), "Perdu.")
    click(within(dialog).getByRole("button", { name: "Fermer" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  test("un clic à côté ne ferme pas la fenêtre : le texte ne se perd pas sur un faux clic", async () => {
    await openModal()
    const field = await editorField()
    await writeRichText(field, "En cours.")

    // Le fond de la fenêtre doit exister : sinon le test ne prouverait rien.
    const backdrop = document.querySelector('[data-slot="dialog-overlay"]')
    expect(backdrop).not.toBeNull()
    click(backdrop as HTMLElement)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(field).toHaveTextContent("En cours.")
  })
})
