import {
  EMPTY_TIPTAP_DOC,
  type TipTapDoc,
  type TipTapNode,
} from "@/db/utils/tiptap-doc"

export type { TipTapDoc, TipTapMark, TipTapNode } from "@/db/utils/tiptap-doc"

// Le texte d'une description est un document TipTap (jsonb). Tant que l'éditeur n'existe pas, l'app lit et écrit du
// texte brut : ces deux fonctions font le passage, sans perte pour le texte (la mise en forme d'un document, elle,
// ne survit pas à `docToText`).

// Un document d'éditeur vide (une copie : l'appelant peut la modifier).
export const emptyDoc = (): TipTapDoc => structuredClone(EMPTY_TIPTAP_DOC)

// Les nœuds dont les enfants sont des caractères en ligne (le reste contient d'autres blocs).
const TEXT_BLOCKS = new Set(["paragraph", "heading", "codeBlock"])

function nodeText(node: TipTapNode): string {
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return "\n"
  const separator = TEXT_BLOCKS.has(node.type) ? "" : "\n"
  return (node.content ?? []).map(nodeText).join(separator)
}

// Le texte brut d'un document : un bloc par ligne, sans mise en forme.
export function docToText(doc: TipTapDoc): string {
  return doc.content.map(nodeText).join("\n")
}

// Texte brut -> document : une ligne vide sépare deux paragraphes, un retour à la ligne devient un `hardBreak`.
export function textToDoc(raw: string): TipTapDoc {
  const blocks: string[][] = [[]]
  for (const line of raw.replace(/\r\n?/g, "\n").split("\n")) {
    const trimmed = line.trim()
    if (trimmed === "") blocks.push([])
    else blocks[blocks.length - 1]?.push(trimmed)
  }
  const paragraphs = blocks
    .filter((lines) => lines.length > 0)
    .map((lines) => ({
      type: "paragraph",
      content: lines.flatMap((line, index): TipTapNode[] => [
        ...(index > 0 ? [{ type: "hardBreak" }] : []),
        { type: "text", text: line },
      ]),
    }))
  return paragraphs.length > 0
    ? { type: "doc", content: paragraphs }
    : emptyDoc()
}
