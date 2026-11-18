import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { RichTextContent } from "../rich-text-content"

function renderContent(markdown: string) {
  const { container } = render(<RichTextContent markdown={markdown} />)
  return container.firstElementChild as HTMLElement
}

describe("RichTextContent", () => {
  test("rend la mise en forme du Markdown", () => {
    const root = renderContent(
      "## Salon\n\nUn **grand** séjour, ~~vendu~~ rénové.\n\n- terrasse\n- garage\n\n1. un\n2. deux\n\n> Vue mer"
    )

    expect(root.querySelector("h2")).toHaveTextContent("Salon")
    expect(root.querySelector("strong")).toHaveTextContent("grand")
    expect(root.querySelector("del")).toHaveTextContent("vendu")
    expect(root.querySelectorAll("ul > li")).toHaveLength(2)
    expect(root.querySelectorAll("ol > li")).toHaveLength(2)
    expect(root.querySelector("blockquote")).toHaveTextContent("Vue mer")
  })

  test("un retour à la ligne forcé reste un retour à la ligne", () => {
    const root = renderContent("Ligne 1  \nLigne 2")

    expect(root.querySelector("br")).not.toBeNull()
  })

  test("un lien s'ouvre dans un autre onglet, sans référent", () => {
    renderContent("[Notre site](https://example.com)")

    const link = screen.getByRole("link", { name: "Notre site" })
    expect(link).toHaveAttribute("href", "https://example.com")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"))
    expect(link).toHaveAttribute("rel", expect.stringContaining("noreferrer"))
  })

  test("le HTML brut n'est jamais interprété : il s'affiche comme du texte", () => {
    const root = renderContent(
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">'
    )

    expect(root.querySelector("script")).toBeNull()
    expect(root.querySelector("img")).toBeNull()
    expect(root).toHaveTextContent("<script>alert(1)</script>")
  })

  test("une adresse javascript: n'est pas un lien", () => {
    renderContent("[piège](javascript:alert(1))")

    const link = screen.queryByRole("link", { name: "piège" })
    expect(link?.getAttribute("href") ?? "").not.toMatch(/^javascript:/i)
  })

  test("les images ne sont pas rendues", () => {
    const root = renderContent("![plan](https://example.com/plan.png)")

    expect(root.querySelector("img")).toBeNull()
  })

  test("la classe de l'appelant s'ajoute à la typographie", () => {
    const { container } = render(
      <RichTextContent markdown="Texte" className="text-red-500" />
    )

    expect(container.firstElementChild).toHaveClass("text-red-500")
    expect(container.firstElementChild).toHaveAttribute(
      "data-slot",
      "rich-text-content"
    )
  })
})
