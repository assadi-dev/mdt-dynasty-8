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

describe("titres et petit texte", () => {
  test("les six niveaux de titre du Markdown font l'aller-retour", () => {
    const markdown = [1, 2, 3, 4, 5, 6]
      .map((level) => `${"#".repeat(level)} Titre ${level}`)
      .join("\n\n")

    const doc = markdownToDoc(markdown)

    expect(doc.content.map((node) => node.attrs?.level)).toEqual([
      1, 2, 3, 4, 5, 6,
    ])
    expect(docToMarkdown(doc)).toBe(markdown)
  })

  test("un paragraphe `<small>…</small>` devient un paragraphe « petit texte »", () => {
    const doc = markdownToDoc("<small>Mentions **légales**</small>")

    expect(doc.content).toHaveLength(1)
    expect(doc.content[0]).toMatchObject({
      type: "paragraph",
      attrs: { small: true },
    })
    // Les balises ne restent pas dans le texte ; la mise en forme intérieure est gardée.
    expect(doc.content[0]?.content).toEqual([
      { type: "text", text: "Mentions " },
      { type: "text", text: "légales", marks: [{ type: "bold" }] },
    ])
  })

  test("un petit texte s'écrit en Markdown avec ses balises, et un texte normal sans", () => {
    const markdown =
      "Texte normal.\n\n<small>Petit **texte**.</small>\n\nSuite."

    const doc = markdownToDoc(markdown)

    expect(doc.content.map((node) => node.attrs?.small ?? false)).toEqual([
      false,
      true,
      false,
    ])
    expect(docToMarkdown(doc)).toBe(markdown)
  })

  test("un petit texte multi-lignes (retour à la ligne forcé) fait l'aller-retour", () => {
    const markdown = "<small>Ligne 1  \nLigne 2</small>"

    expect(docToMarkdown(markdownToDoc(markdown))).toBe(markdown)
  })

  test("un petit texte dans une liste ou une citation fait l'aller-retour", () => {
    const markdown =
      "- <small>petit</small>\n- normal\n\n> <small>citation</small>"

    expect(docToMarkdown(markdownToDoc(markdown))).toBe(markdown)
  })

  test("une balise non refermée, ou au milieu d'une phrase, n'est pas un petit texte", () => {
    for (const markdown of [
      "<small>jamais refermée",
      "avant <small>milieu</small> après",
      "<small>début</small> puis la suite",
    ]) {
      const [first] = markdownToDoc(markdown).content
      expect(first?.attrs?.small ?? false).toBe(false)
    }
  })

  test("un petit texte vide ne laisse pas de balises seules", () => {
    const doc: TipTapDoc = {
      type: "doc",
      content: [
        { type: "paragraph", attrs: { small: true } },
        { type: "paragraph", content: [{ type: "text", text: "Suite." }] },
      ],
    }

    expect(docToMarkdown(doc)).toBe("Suite.")
  })

  test("un titre n'est jamais un petit texte, et un petit texte n'est jamais un titre", () => {
    const doc = markdownToDoc("## Titre\n\n<small>Petit</small>")

    expect(doc.content[0]).toMatchObject({ type: "heading" })
    expect(doc.content[0]?.attrs).not.toHaveProperty("small")
    expect(doc.content[1]).toMatchObject({
      type: "paragraph",
      attrs: { small: true },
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
