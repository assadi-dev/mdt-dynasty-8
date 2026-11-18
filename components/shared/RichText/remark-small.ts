import { SMALL_CLOSE, SMALL_OPEN } from "@/lib/rich-text-syntax"

// Un nœud de l'arbre Markdown (mdast), réduit à ce dont le plugin a besoin.
type MdNode = {
  type: string
  value?: string
  children?: MdNode[]
  data?: object
  spread?: boolean | null
}

const isHtml = (node: MdNode | undefined, tag: string) =>
  node?.type === "html" && node.value?.trim().toLowerCase() === tag

// Un paragraphe `<small>…</small>` (`lib/rich-text-syntax.ts`) : le HTML brut n'étant jamais interprété par
// `RichTextContent`, ce plugin reconnaît les deux balises qui enveloppent un paragraphe, les retire et marque le paragraphe
// `data-size="small"` (le style vient de `RICH_TEXT_PROSE`). Toute autre balise reste du texte. Rend `true` si le paragraphe
// est un petit texte.
function markSmall(paragraph: MdNode): boolean {
  const children = paragraph.children
  if (!children || children.length < 2) return false
  if (!isHtml(children[0], SMALL_OPEN) || !isHtml(children.at(-1), SMALL_CLOSE))
    return false
  paragraph.children = children.slice(1, -1)
  paragraph.data = { ...paragraph.data, hProperties: { dataSize: "small" } }
  return true
}

function visit(node: MdNode) {
  let hasSmall = false
  for (const child of node.children ?? []) {
    if (child.type === "paragraph" && markSmall(child)) hasSmall = true
    visit(child)
  }
  // Dans une liste « serrée », le rendu retire le `<p>` autour du texte d'un élément, et avec lui l'attribut `data-size` : le
  // petit texte s'afficherait en taille normale. Un élément « espacé » garde ses paragraphes (leur marge est nulle dans
  // `RICH_TEXT_PROSE`, l'aspect ne change pas).
  if (node.type === "listItem" && hasSmall) node.spread = true
}

// Plugin remark : à passer à `remarkPlugins` de `react-markdown`.
export function remarkSmall() {
  return (tree: MdNode) => visit(tree)
}
