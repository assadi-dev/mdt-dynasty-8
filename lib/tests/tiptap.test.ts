// @vitest-environment node
// Ces fonctions tournent sur le serveur, sans DOM : le test aussi (le HTML brut d'un Markdown s'y lit autrement que dans le
// navigateur, cf. `markdownToDoc`).
import { describe, expect, test } from "vitest"

import {
  docToMarkdown,
  docToText,
  emptyDoc,
  markdownToDoc,
  markdownToPlainText,
  textToDoc,
  type TipTapDoc,
} from "../tiptap"

const MARKDOWN = [
  "## Salon",
  "",
  "Un **grand** séjour, un *beau* jardin, ~~vendu~~ rénové.",
  "",
  "- terrasse",
  "- garage",
  "",
  "1. un",
  "2. deux",
  "",
  "> Vue mer",
].join("\n")

describe("markdownToDoc / docToMarkdown", () => {
  test("un Markdown fait l'aller-retour sans perte", () => {
    expect(docToMarkdown(markdownToDoc(MARKDOWN))).toBe(MARKDOWN)
  })

  test("le Markdown devient un document TipTap, avec ses marques", () => {
    const doc = markdownToDoc("Un **grand** séjour.")

    expect(doc.type).toBe("doc")
    expect(doc.content[0]?.type).toBe("paragraph")
    expect(doc.content[0]?.content).toContainEqual({
      type: "text",
      text: "grand",
      marks: [{ type: "bold" }],
    })
  })

  test("un titre garde son niveau, une liste ses éléments", () => {
    const doc = markdownToDoc("### Détails\n\n- a\n- b")

    expect(doc.content[0]).toMatchObject({
      type: "heading",
      attrs: { level: 3 },
    })
    expect(doc.content[1]?.type).toBe("bulletList")
    expect(doc.content[1]?.content).toHaveLength(2)
  })

  test("un texte vide donne le document d'un éditeur vide, et inversement", () => {
    expect(markdownToDoc("")).toEqual(emptyDoc())
    expect(markdownToDoc("  \n\n ")).toEqual(emptyDoc())
    expect(docToMarkdown(emptyDoc())).toBe("")
  })

  test("les fins de ligne de Windows sont normalisées", () => {
    expect(docToMarkdown(markdownToDoc("Un\r\n\r\nDeux"))).toBe("Un\n\nDeux")
  })

  test("un retour à la ligne forcé fait l'aller-retour", () => {
    const doc = markdownToDoc("Ligne 1  \nLigne 2")

    expect(doc.content[0]?.content?.map((node) => node.type)).toEqual([
      "text",
      "hardBreak",
      "text",
    ])
    expect(docToMarkdown(doc)).toBe("Ligne 1  \nLigne 2")
  })

  test("les paragraphes vides, que TipTap laisse entre deux blocs ou à la fin, ne font pas de lignes blanches en trop", () => {
    const doc: TipTapDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Un" }] },
        { type: "paragraph" },
        { type: "paragraph", content: [{ type: "text", text: "Deux" }] },
        { type: "paragraph" },
      ],
    }

    expect(docToMarkdown(doc)).toBe("Un\n\nDeux")
  })

  test("ce que le Markdown ne dit pas (souligné, couleur, alignement d'une fiche V1) est écarté, le texte reste", () => {
    const doc: TipTapDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [
            {
              type: "text",
              text: "Centré ",
              marks: [{ type: "textStyle", attrs: { color: "#ff0000" } }],
            },
            {
              type: "text",
              text: "souligné",
              marks: [{ type: "underline" }, { type: "bold" }],
            },
          ],
        },
      ],
    }

    expect(docToMarkdown(doc)).toBe("Centré **souligné**")
  })

  test("sur le serveur, le HTML brut reste du texte : il ne devient jamais un nœud", () => {
    const doc = markdownToDoc("<script>alert(1)</script>")

    expect(doc.content).toHaveLength(1)
    expect(doc.content[0]?.type).toBe("paragraph")
    expect(doc.content[0]?.content?.[0]).toMatchObject({
      type: "text",
      text: "<script>alert(1)</script>",
    })
  })
})

describe("markdownToPlainText", () => {
  test("le texte d'un Markdown, sans sa mise en forme", () => {
    expect(markdownToPlainText("## Salon\n\nUn **grand** séjour.")).toBe(
      "Salon\nUn grand séjour."
    )
  })

  test("un texte vide donne un texte vide", () => {
    expect(markdownToPlainText("")).toBe("")
  })
})

describe("textToDoc (reprise des fiches V1 en texte brut)", () => {
  test("le texte n'est pas lu comme du Markdown", () => {
    const doc = textToDoc("- pas une liste\n\n# pas un titre")

    expect(doc.content.map((node) => node.type)).toEqual([
      "paragraph",
      "paragraph",
    ])
    expect(docToText(doc)).toBe("- pas une liste\n# pas un titre")
  })

  test("une ligne vide sépare deux paragraphes, un retour à la ligne devient un hardBreak", () => {
    const doc = textToDoc("Ligne 1\nLigne 2\n\nLigne 3")

    expect(doc.content).toHaveLength(2)
    expect(doc.content[0]?.content?.map((node) => node.type)).toEqual([
      "text",
      "hardBreak",
      "text",
    ])
  })

  test("un texte vide donne le document d'un éditeur vide", () => {
    expect(textToDoc("  ")).toEqual(emptyDoc())
  })
})
