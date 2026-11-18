import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"

import { remarkSmall } from "./remark-small"
import { RICH_TEXT_PROSE } from "./rich-text-styles"

// Un lien d'un texte saisi par un agent s'ouvre dans un autre onglet, sans donner la main à la page ni de référent.
const COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ),
}

// Le rendu en lecture seule d'un texte riche en **Markdown** (celui de `RichTextEditor`), avec la même typographie que
// l'éditeur. Sûr pour un texte saisi par un tiers : le HTML brut n'est jamais interprété (il s'affiche comme du texte),
// les adresses `javascript:` sont écartées par `react-markdown`, et les images ne sont pas rendues. Seule exception au HTML
// brut : le paragraphe `<small>…</small>`, le « petit texte » (`remarkSmall`). La couleur et la taille viennent de
// `className` (le texte hérite de `currentColor`). Sans état : utilisable côté serveur.
export function RichTextContent({
  markdown,
  className,
}: {
  markdown: string
  className?: string
}) {
  return (
    <div
      data-slot="rich-text-content"
      className={cn(RICH_TEXT_PROSE, className)}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkSmall]}
        components={COMPONENTS}
        disallowedElements={["img"]}
        unwrapDisallowed
      >
        {markdown}
      </ReactMarkdown>
    </div>
  )
}
