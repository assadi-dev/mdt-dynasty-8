import type { ChainedCommands, Editor } from "@tiptap/react"

// Le style du bloc sous le curseur (le sélecteur de la barre d'outils), dans l'ordre de la liste : les six titres, le texte
// normal, le petit texte.
export const BLOCK_STYLES = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "paragraph",
  "small",
] as const

export type BlockStyle = (typeof BLOCK_STYLES)[number]

const isBlockStyle = (value: unknown): value is BlockStyle =>
  (BLOCK_STYLES as readonly unknown[]).includes(value)

// Le style du bloc où se trouve le curseur ; ce qui n'est ni un titre ni un petit texte (un bloc de code collé…) se lit
// comme du texte normal.
export function blockStyleOf(editor: Editor): BlockStyle {
  if (editor.isActive("heading")) {
    const style = `h${editor.getAttributes("heading").level}`
    return isBlockStyle(style) ? style : "paragraph"
  }
  return editor.isActive("paragraph", { small: true }) ? "small" : "paragraph"
}

// Applique un style au bloc sous le curseur (ou à tous ceux de la sélection). `small` est posé explicitement à `false` pour
// le texte normal : TipTap recopie sinon les attributs du bloc d'origine, et un petit texte resterait petit.
export function applyBlockStyle(chain: ChainedCommands, style: BlockStyle) {
  if (style === "paragraph") return chain.setNode("paragraph", { small: false })
  if (style === "small") return chain.setNode("paragraph", { small: true })
  return chain.setHeading({
    level: Number(style.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6,
  })
}
