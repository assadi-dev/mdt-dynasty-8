import { ListItem } from "@tiptap/extension-list"
import { Paragraph } from "@tiptap/extension-paragraph"
import { Markdown } from "@tiptap/markdown"
import StarterKit from "@tiptap/starter-kit"

import { SMALL_CLOSE, SMALL_OPEN } from "@/lib/rich-text-syntax"

// Les six niveaux de titre du Markdown (`#` à `######`).
export const RICH_TEXT_HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const

type InlineToken = { type?: string; raw?: string; text?: string }

const isHtmlTag = (token: InlineToken | undefined, tag: string) =>
  token?.type === "html" &&
  (token.raw ?? token.text ?? "").trim().toLowerCase() === tag

// Les jetons d'un paragraphe `<small>…</small>` sans leurs deux balises ; `null` pour tout autre paragraphe. La balise est
// reconnue sur les jetons du Markdown, pas dans le DOM : sans DOM (le serveur), le HTML brut resterait du texte.
function unwrapSmall<T extends InlineToken>(
  tokens: T[] | undefined
): T[] | null {
  if (!tokens || tokens.length < 2) return null
  const wrapped =
    isHtmlTag(tokens[0], SMALL_OPEN) && isHtmlTag(tokens.at(-1), SMALL_CLOSE)
  return wrapped ? tokens.slice(1, -1) : null
}

// Le paragraphe de TipTap, avec une variante « petit texte » (`small`) : rendue `<p data-size="small">` (le style vient de
// `RICH_TEXT_PROSE`), écrite en Markdown `<small>…</small>` (`lib/rich-text-syntax.ts`) et relue de même. Tout le reste
// (paragraphe vide, image seule) est celui de TipTap.
const SmallParagraph = Paragraph.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      small: {
        default: false,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-size") === "small",
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.small ? { "data-size": "small" } : {},
      },
    }
  },
  parseMarkdown(token, helpers) {
    const inner = unwrapSmall(token.tokens)
    if (!inner) return this.parent?.(token, helpers) ?? []
    return helpers.createNode(
      "paragraph",
      { small: true },
      helpers.parseInline(inner)
    )
  },
  renderMarkdown(node, helpers, context) {
    const markdown = this.parent?.(node, helpers, context) ?? ""
    return node?.attrs?.small && markdown
      ? `${SMALL_OPEN}${markdown}${SMALL_CLOSE}`
      : markdown
  },
})

// Marked donne à l'élément d'une liste des jetons `text`, pas un `paragraph` : `SmallParagraph` n'y serait jamais appelé et
// `- <small>petit</small>` se relirait comme du texte littéral. Quand le premier jeton d'un élément est un petit texte, on le
// présente donc comme un paragraphe ; tout le reste est l'analyse de TipTap.
const SmallListItem = ListItem.extend({
  parseMarkdown(token, helpers) {
    const [first, ...rest] = token.tokens ?? []
    if (first?.type === "text" && unwrapSmall(first.tokens)) {
      const asParagraph = {
        ...token,
        tokens: [{ ...first, type: "paragraph" }, ...rest],
      }
      return this.parent?.(asParagraph, helpers) ?? []
    }
    return this.parent?.(token, helpers) ?? []
  },
})

// Les extensions TipTap du texte riche, **une seule liste pour l'éditeur et pour le serveur** : l'éditeur
// (`components/shared/RichText/`) et la conversion Markdown <-> document (`lib/tiptap.ts`) partagent le même schéma, un
// document écrit par l'un se relit donc sans perte par l'autre.
//
// - `underline` est retiré : le Markdown n'a pas de souligné, il ne survivrait pas à l'enregistrement ;
// - les six niveaux de titre, et le paragraphe « petit texte » (`SmallParagraph`, `SmallListItem`) à la place de ceux du
//   `StarterKit` ;
// - les liens ne s'ouvrent pas d'un clic (on est en train d'écrire), les adresses saisies deviennent des liens ;
// - `Markdown` apporte `editor.getMarkdown()` et `contentType: "markdown"`.
//
// Une fonction, pas une constante : chaque éditeur reçoit ses propres instances.
export function createRichTextExtensions() {
  return [
    StarterKit.configure({
      underline: false,
      paragraph: false,
      listItem: false,
      heading: { levels: [...RICH_TEXT_HEADING_LEVELS] },
      link: { openOnClick: false, autolink: true },
    }),
    SmallParagraph,
    SmallListItem,
    Markdown,
  ]
}
