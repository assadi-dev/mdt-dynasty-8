import { MarkdownManager } from "@tiptap/markdown"

import {
  EMPTY_TIPTAP_DOC,
  type TipTapDoc,
  type TipTapNode,
} from "@/db/utils/tiptap-doc"
import { createRichTextExtensions } from "@/lib/tiptap-extensions"

export type { TipTapDoc, TipTapMark, TipTapNode } from "@/db/utils/tiptap-doc"

// La description d'un bien est un document TipTap (jsonb) en base ; l'app, elle, échange du **Markdown** : la route, le
// DTO et le formulaire portent une chaîne, l'éditeur (`components/shared/RichText/`) la lit et la rend en Markdown. Ces
// fonctions font le passage côté serveur, avec les mêmes extensions que l'éditeur (`lib/tiptap-extensions.ts`).
//
// Ce que le Markdown ne dit pas se perd au passage : l'alignement, les couleurs, le souligné d'une description reprise de
// la V1. Un bien dont on ne modifie pas la description n'est donc jamais réécrit (`features/properties/services.ts`).

// Un document d'éditeur vide (une copie : l'appelant peut la modifier).
export const emptyDoc = (): TipTapDoc => structuredClone(EMPTY_TIPTAP_DOC)

// Le convertisseur, créé à la première demande (il charge toutes les extensions).
let manager: MarkdownManager | undefined
const markdownManager = () =>
  (manager ??= new MarkdownManager({ extensions: createRichTextExtensions() }))

// Un paragraphe sans contenu : TipTap en laisse un à la fin d'un document, et un document peut en porter entre deux blocs.
const isEmptyParagraph = (node: TipTapNode) =>
  node.type === "paragraph" && !node.content?.length

// Document -> Markdown. Les paragraphes vides sont retirés (ils ne donneraient que des lignes blanches en trop) ; un
// document vide rend `""`.
export function docToMarkdown(doc: TipTapDoc): string {
  const content = doc.content.filter((node) => !isEmptyParagraph(node))
  if (content.length === 0) return ""
  return markdownManager().serialize({ type: "doc", content }).trim()
}

// Markdown -> document ; un texte vide (ou réduit à des blancs) donne le document d'un éditeur vide.
//
// Le HTML brut d'un Markdown ne se lit pas pareil selon l'environnement : sans DOM (le serveur) il reste du texte, avec un
// DOM (l'éditeur du navigateur) `@tiptap/markdown` le passe au schéma, qui garde ce qu'il connaît (`<b>` : gras) et
// jette le reste (`<script>`). Dans les deux cas rien d'autre qu'un nœud du schéma n'entre dans le document, et le rendu
// public (`RichTextContent`) n'interprète jamais de HTML.
export function markdownToDoc(markdown: string): TipTapDoc {
  const parsed = markdownManager().parse(markdown.replace(/\r\n?/g, "\n"))
  const content = (parsed.content ?? []) as TipTapNode[]
  return content.every(isEmptyParagraph) ? emptyDoc() : { type: "doc", content }
}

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

// Texte brut -> document : une ligne vide sépare deux paragraphes, un retour à la ligne devient un `hardBreak`. Le texte
// n'est **pas** lu comme du Markdown (un `-` ou un `1.` en début de ligne reste du texte) : c'est la reprise des fiches V1
// en texte brut (`database/import-v1/`), pas la saisie d'une description.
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

// Le texte brut d'un Markdown, sans sa mise en forme : pour un aperçu de quelques lignes.
export function markdownToPlainText(markdown: string): string {
  return docToText(markdownToDoc(markdown)).trim()
}
