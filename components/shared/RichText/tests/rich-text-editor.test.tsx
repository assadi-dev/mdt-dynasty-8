import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { describe, expect, test, vi } from "vitest"

import { RichTextEditor } from "../rich-text-editor"
import { writeRichText } from "./write-rich-text"

const LABEL = "Texte de présentation"

// L'éditeur est monté après le premier rendu (`immediatelyRender: false`) : on attend sa zone de saisie.
const textbox = () => screen.findByRole("textbox", { name: LABEL })

function Harness({
  initial = "",
  onChange,
}: {
  initial?: string
  onChange?: (markdown: string) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <RichTextEditor
      value={value}
      onChange={(markdown) => {
        setValue(markdown)
        onChange?.(markdown)
      }}
      aria-label={LABEL}
    />
  )
}

describe("RichTextEditor", () => {
  test("une zone de saisie nommée et une barre d'outils de mise en forme", async () => {
    render(<Harness />)

    const input = await textbox()
    expect(input).toHaveAttribute("aria-multiline", "true")
    expect(input).toHaveAttribute("contenteditable", "true")
    expect(
      screen.getByRole("toolbar", { name: "Mise en forme" })
    ).toBeInTheDocument()
    for (const name of [
      "Gras",
      "Italique",
      "Barré",
      "Liste à puces",
      "Liste numérotée",
      "Citation",
      "Défaire",
      "Refaire",
      "Effacer le contenu",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument()
    }
    // Les titres, le texte normal et le petit texte sont un sélecteur, pas des boutons.
    expect(
      screen.getByRole("combobox", { name: "Style du texte" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^(Titre|Sous-titre)/ })
    ).not.toBeInTheDocument()
  })

  test("lit le Markdown de départ et le met en forme", async () => {
    render(
      <Harness
        initial={"## Salon\n\nUn **grand** séjour.\n\n- terrasse\n- garage"}
      />
    )

    const input = await textbox()
    await waitFor(() =>
      expect(input.querySelector("h2")).toHaveTextContent("Salon")
    )
    expect(input.querySelector("strong")).toHaveTextContent("grand")
    expect(input.querySelectorAll("ul > li")).toHaveLength(2)
  })

  test("ne rend rien au Markdown tant que l'utilisateur n'a rien modifié", async () => {
    const onChange = vi.fn()
    render(<Harness initial="# Titre" onChange={onChange} />)

    await textbox()

    expect(onChange).not.toHaveBeenCalled()
  })

  test("un bouton de la barre met le texte en forme et rend le Markdown", async () => {
    const onChange = vi.fn()
    render(<Harness initial="Une villa." onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input).toHaveTextContent("Une villa."))

    // Sélectionne tout le texte, puis « Gras ».
    await act(async () => {
      input.focus()
      const range = document.createRange()
      range.selectNodeContents(input.querySelector("p") as HTMLElement)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      document.dispatchEvent(new Event("selectionchange"))
    })
    fireEvent.click(screen.getByRole("button", { name: "Gras" }))

    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(onChange).toHaveBeenLastCalledWith("**Une villa.**")
  })

  test("un bouton de bloc : une liste, enfoncé tant que le curseur y est", async () => {
    const onChange = vi.fn()
    render(<Harness initial="Salon" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input).toHaveTextContent("Salon"))
    const list = screen.getByRole("button", { name: "Liste à puces" })
    expect(list).toHaveAttribute("aria-pressed", "false")

    fireEvent.click(list)

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("- Salon"))
    expect(list).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(list)
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("Salon"))
  })

  test("« Défaire » n'est offert qu'après une modification", async () => {
    render(<Harness initial="Salon" />)
    await textbox()

    expect(screen.getByRole("button", { name: "Défaire" })).toBeDisabled()

    fireEvent.click(screen.getByRole("button", { name: "Liste à puces" }))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Défaire" })).toBeEnabled()
    )
  })

  test("une valeur qui change côté appelant remplace le contenu", async () => {
    function Resettable() {
      const [value, setValue] = useState("Premier texte")
      return (
        <>
          <button type="button" onClick={() => setValue("## Nouveau")}>
            Remplacer
          </button>
          <RichTextEditor
            value={value}
            onChange={setValue}
            aria-label={LABEL}
          />
        </>
      )
    }
    render(<Resettable />)
    const input = await textbox()
    await waitFor(() => expect(input).toHaveTextContent("Premier texte"))

    fireEvent.click(screen.getByRole("button", { name: "Remplacer" }))

    await waitFor(() =>
      expect(input.querySelector("h2")).toHaveTextContent("Nouveau")
    )
    expect(input).not.toHaveTextContent("Premier texte")
  })

  test("un texte brut collé qui ressemble à du Markdown est mis en forme", async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = await textbox()

    await act(async () => {
      input.focus()
      fireEvent.paste(input, {
        clipboardData: {
          getData: (type: string) =>
            type === "text/plain" ? "## Titre\n\n- un\n- deux" : "",
        },
      })
    })

    await waitFor(() => expect(input.querySelector("h2")).not.toBeNull())
    expect(input.querySelectorAll("ul > li")).toHaveLength(2)
    expect(onChange).toHaveBeenLastCalledWith("## Titre\n\n- un\n- deux")
  })

  test("aucune limite de longueur : pas de compteur, un très long texte est rendu en entier", async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = await textbox()

    await writeRichText(input, "mot ".repeat(5000).trim())

    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(onChange.mock.lastCall?.[0]).toHaveLength(5000 * 4 - 1)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(input).not.toHaveAttribute("aria-invalid")
  })

  describe("« Effacer le contenu »", () => {
    const clearButton = () =>
      screen.getByRole("button", { name: "Effacer le contenu" })

    test("vide tout le texte et rend le Markdown vide", async () => {
      const onChange = vi.fn()
      render(
        <Harness
          initial={"## Salon\n\nUn **grand** séjour.\n\n- terrasse"}
          onChange={onChange}
        />
      )
      const input = await textbox()
      await waitFor(() => expect(input.querySelector("h2")).not.toBeNull())

      fireEvent.click(clearButton())

      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(""))
      expect(input.textContent).toBe("")
      expect(input.querySelector("h2")).toBeNull()
      expect(input.querySelector("ul")).toBeNull()
    })

    test("n'est offert que s'il y a un texte à effacer", async () => {
      render(<Harness />)
      const input = await textbox()

      expect(clearButton()).toBeDisabled()

      await writeRichText(input, "Un texte")
      await waitFor(() => expect(clearButton()).toBeEnabled())

      fireEvent.click(clearButton())
      await waitFor(() => expect(clearButton()).toBeDisabled())
    })

    test("n'est pas définitif : « Défaire » rend le texte", async () => {
      const onChange = vi.fn()
      render(<Harness initial="Un **grand** séjour." onChange={onChange} />)
      const input = await textbox()
      await waitFor(() => expect(input).toHaveTextContent("Un grand séjour."))

      fireEvent.click(clearButton())
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(""))

      fireEvent.click(screen.getByRole("button", { name: "Défaire" }))

      await waitFor(() =>
        expect(onChange).toHaveBeenLastCalledWith("Un **grand** séjour.")
      )
      expect(input).toHaveTextContent("Un grand séjour.")
    })

    test("« Défaire » rend tout le texte effacé, même juste après une frappe", async () => {
      // L'historique regroupe les modifications faites à moins d'une demi-seconde : sans précaution, l'effacement se
      // fondrait dans la frappe qui le précède et « Défaire » ne rendrait que le texte d'avant cette frappe.
      const onChange = vi.fn()
      render(<Harness initial="Première phrase." onChange={onChange} />)
      const input = await textbox()
      await waitFor(() => expect(input).toHaveTextContent("Première phrase."))

      await writeRichText(input, "Première phrase. Seconde phrase.")
      fireEvent.click(clearButton())
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(""))

      fireEvent.click(screen.getByRole("button", { name: "Défaire" }))

      await waitFor(() =>
        expect(onChange).toHaveBeenLastCalledWith(
          "Première phrase. Seconde phrase."
        )
      )
    })

    test("est à droite de la barre, après les boutons de mise en forme", async () => {
      render(<Harness />)
      await textbox()

      const buttons = within(
        screen.getByRole("toolbar", { name: "Mise en forme" })
      ).getAllByRole("button")

      expect(buttons.at(-1)).toBe(clearButton())
      expect(clearButton()).toHaveClass("ml-auto")
    })

    test("désactivé : ne s'offre pas non plus", async () => {
      render(
        <RichTextEditor
          value="Texte"
          onChange={() => {}}
          aria-label={LABEL}
          disabled
        />
      )
      await textbox()

      expect(clearButton()).toBeDisabled()
    })
  })

  test("désactivé : on ne peut ni écrire ni mettre en forme", async () => {
    render(
      <RichTextEditor
        value="Texte"
        onChange={() => {}}
        aria-label={LABEL}
        disabled
      />
    )
    const input = await textbox()

    expect(input).toHaveAttribute("contenteditable", "false")
    expect(screen.getByRole("button", { name: "Gras" })).toBeDisabled()
  })
})
