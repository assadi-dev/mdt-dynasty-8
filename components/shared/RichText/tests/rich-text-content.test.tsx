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

  test("les six niveaux de titre sont rendus en h1 à h6", () => {
    const root = renderContent(
      [1, 2, 3, 4, 5, 6].map((n) => `${"#".repeat(n)} Niveau ${n}`).join("\n\n")
    )

    for (const n of [1, 2, 3, 4, 5, 6]) {
      expect(root.querySelector(`h${n}`)).toHaveTextContent(`Niveau ${n}`)
    }
  })

  describe("petit texte (`<small>…</small>`)", () => {
    test("un paragraphe enveloppé est un paragraphe `data-size=small`, sans les balises", () => {
      const root = renderContent(
        "Normal.\n\n<small>Mentions **légales**.</small>\n\nSuite."
      )

      const small = root.querySelectorAll("p[data-size='small']")
      expect(small).toHaveLength(1)
      expect(small[0]).toHaveTextContent("Mentions légales.")
      expect(small[0].querySelector("strong")).toHaveTextContent("légales")
      expect(root).not.toHaveTextContent("<small>")
      expect(root.querySelectorAll("p:not([data-size])")).toHaveLength(2)
    })

    test("dans une liste et dans une citation", () => {
      const root = renderContent(
        "- <small>petit</small>\n- normal\n\n> <small>cité</small>"
      )

      expect(root.querySelectorAll("p[data-size='small']")).toHaveLength(2)
      expect(root.querySelector("li p[data-size='small']")).toHaveTextContent(
        "petit"
      )
      expect(
        root.querySelector("blockquote p[data-size='small']")
      ).toHaveTextContent("cité")
    })

    test("une balise au milieu d'une phrase ou non refermée reste du texte", () => {
      const root = renderContent(
        "avant <small>milieu</small> après\n\n<small>jamais refermée"
      )

      expect(root.querySelector("[data-size]")).toBeNull()
      expect(root).toHaveTextContent("<small>milieu</small>")
    })

    test("seule la balise exacte est reconnue : une balise avec attribut reste du texte, sans attribut posé", () => {
      const root = renderContent('<small onclick="alert(1)">x</small>')

      expect(root.querySelector("[data-size]")).toBeNull()
      expect(root.querySelector("[onclick]")).toBeNull()
      expect(root.querySelector("small")).toBeNull()
      expect(root).toHaveTextContent('<small onclick="alert(1)">')
    })

    test("les autres balises HTML d'un petit texte ne sont pas interprétées", () => {
      const root = renderContent("<small><script>alert(1)</script></small>")

      expect(root.querySelector("script")).toBeNull()
      expect(root.querySelector("p[data-size='small']")).not.toBeNull()
    })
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
