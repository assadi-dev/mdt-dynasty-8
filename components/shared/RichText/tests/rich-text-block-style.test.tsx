import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { describe, expect, test, vi } from "vitest"

import { RichTextEditor } from "../rich-text-editor"

const LABEL = "Texte de présentation"
const textbox = () => screen.findByRole("textbox", { name: LABEL })
const styleSelect = () =>
  screen.getByRole("combobox", { name: "Style du texte" })

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre le sélecteur, choisit un style, puis attend que la liste soit refermée : une liste rouverte avant sa fermeture
// complète ignore le clic.
async function choose(style: string) {
  click(styleSelect())
  click(await screen.findByRole("option", { name: style }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

function Harness({
  initial = "",
  onChange,
  disabled = false,
}: {
  initial?: string
  onChange?: (markdown: string) => void
  disabled?: boolean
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
      disabled={disabled}
    />
  )
}

describe("sélecteur de style du texte", () => {
  test("huit choix, dans l'ordre : les six titres, le texte normal, le petit texte", async () => {
    render(<Harness />)
    await textbox()

    click(styleSelect())

    const options = await screen.findAllByRole("option")
    expect(options.map((option) => option.textContent)).toEqual([
      "Titre 1",
      "Titre 2",
      "Titre 3",
      "Titre 4",
      "Titre 5",
      "Titre 6",
      "Normal",
      "Petit",
    ])
  })

  test("montre le style du bloc sous le curseur", async () => {
    const { unmount } = render(<Harness initial="Un texte." />)
    await textbox()
    expect(styleSelect()).toHaveTextContent("Normal")
    unmount()

    for (const [markdown, label] of [
      ["# a", "Titre 1"],
      ["## a", "Titre 2"],
      ["### a", "Titre 3"],
      ["#### a", "Titre 4"],
      ["##### a", "Titre 5"],
      ["###### a", "Titre 6"],
      ["<small>a</small>", "Petit"],
    ] as const) {
      const view = render(<Harness initial={markdown} />)
      await textbox()
      await waitFor(() => expect(styleSelect()).toHaveTextContent(label))
      view.unmount()
    }
  })

  test.each([
    ["Titre 1", "# Salon"],
    ["Titre 2", "## Salon"],
    ["Titre 3", "### Salon"],
    ["Titre 4", "#### Salon"],
    ["Titre 5", "##### Salon"],
    ["Titre 6", "###### Salon"],
    ["Petit", "<small>Salon</small>"],
  ])("« %s » écrit %s en Markdown", async (style, markdown) => {
    const onChange = vi.fn()
    render(<Harness initial="Salon" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input).toHaveTextContent("Salon"))

    await choose(style)

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(markdown))
    expect(styleSelect()).toHaveTextContent(style)
  })

  // Un seul choix par test : sous jsdom, Base UI ne termine pas la fermeture de la liste (pas d'animations), un second clic sur le
  // sélecteur la refermerait au lieu de la rouvrir. Dans un vrai navigateur, la réouverture marche (recette dans Chrome).
  test("« Titre 4 » rend une balise h4", async () => {
    render(<Harness initial="Salon" />)
    const input = await textbox()

    await choose("Titre 4")

    await waitFor(() =>
      expect(input.querySelector("h4")).toHaveTextContent("Salon")
    )
  })

  test("« Petit » rend un paragraphe `data-size=small`, pas un titre", async () => {
    render(<Harness initial="## Salon" />)
    const input = await textbox()
    await waitFor(() => expect(input.querySelector("h2")).not.toBeNull())

    await choose("Petit")

    await waitFor(() =>
      expect(input.querySelector("p[data-size='small']")).toHaveTextContent(
        "Salon"
      )
    )
    expect(input.querySelector("h2")).toBeNull()
  })

  test("« Normal » défait un titre", async () => {
    const onChange = vi.fn()
    render(<Harness initial="## Salon" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input.querySelector("h2")).not.toBeNull())

    await choose("Normal")

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("Salon"))
    expect(input.querySelector("h2")).toBeNull()
    expect(styleSelect()).toHaveTextContent("Normal")
  })

  test("« Normal » défait un petit texte : TipTap recopie sinon l'attribut du bloc d'origine", async () => {
    const onChange = vi.fn()
    render(<Harness initial="<small>Salon</small>" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() =>
      expect(input.querySelector("p[data-size='small']")).not.toBeNull()
    )

    await choose("Normal")

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("Salon"))
    expect(input.querySelector("p[data-size='small']")).toBeNull()
    expect(styleSelect()).toHaveTextContent("Normal")
  })

  test("d'un titre au petit texte", async () => {
    const onChange = vi.fn()
    render(<Harness initial="### Salon" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input.querySelector("h3")).not.toBeNull())

    await choose("Petit")

    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith("<small>Salon</small>")
    )
  })

  test("du petit texte à un titre", async () => {
    const onChange = vi.fn()
    render(<Harness initial="<small>Salon</small>" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() =>
      expect(input.querySelector("p[data-size='small']")).not.toBeNull()
    )

    await choose("Titre 1")

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("# Salon"))
    expect(input.querySelector("p[data-size='small']")).toBeNull()
  })

  test("la mise en forme du texte est gardée quand on change de style", async () => {
    const onChange = vi.fn()
    render(<Harness initial="Un **grand** séjour." onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input.querySelector("strong")).not.toBeNull())

    await choose("Petit")

    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(
        "<small>Un **grand** séjour.</small>"
      )
    )
  })

  test("un petit texte dans une liste est gardé", async () => {
    const onChange = vi.fn()
    render(<Harness initial="- Salon" onChange={onChange} />)
    const input = await textbox()
    await waitFor(() => expect(input.querySelector("li")).not.toBeNull())

    await choose("Petit")

    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith("- <small>Salon</small>")
    )
    expect(input.querySelector("li p[data-size='small']")).not.toBeNull()
  })

  test("un petit texte relu dans une liste, dans une citation et au milieu d'autres blocs", async () => {
    render(
      <Harness
        initial={
          "- <small>petit</small>\n- normal\n\n> <small>cité</small>\n\nFin."
        }
      />
    )
    const input = await textbox()

    await waitFor(() =>
      expect(input.querySelectorAll("p[data-size='small']")).toHaveLength(2)
    )
    expect(input).toHaveTextContent("petitnormalcitéFin.")
    // Les balises ne sont pas du texte.
    expect(input).not.toHaveTextContent("<small>")
  })

  test("désactivé : le sélecteur l'est aussi", async () => {
    render(<Harness initial="Salon" disabled />)
    await textbox()

    expect(styleSelect()).toBeDisabled()
  })

  test("la liste ne s'ouvre que dans la barre d'outils", async () => {
    render(<Harness />)
    await textbox()

    expect(
      within(screen.getByRole("toolbar", { name: "Mise en forme" })).getByRole(
        "combobox",
        { name: "Style du texte" }
      )
    ).toBeInTheDocument()
  })
})
