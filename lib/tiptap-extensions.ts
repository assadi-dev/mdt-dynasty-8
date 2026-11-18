import { Markdown } from "@tiptap/markdown"
import StarterKit from "@tiptap/starter-kit"

// Les niveaux de titre du texte riche : le titre de la page est déjà un `h1`, et la section qui porte le texte un `h2`.
export const RICH_TEXT_HEADING_LEVELS = [2, 3] as const

// Les extensions TipTap du texte riche, **une seule liste pour l'éditeur et pour le serveur** : l'éditeur
// (`components/shared/RichText/`) et la conversion Markdown <-> document (`lib/tiptap.ts`) partagent le même schéma, un
// document écrit par l'un se relit donc sans perte par l'autre.
//
// - `underline` est retiré : le Markdown n'a pas de souligné, il ne survivrait pas à l'enregistrement ;
// - les liens ne s'ouvrent pas d'un clic (on est en train d'écrire), les adresses saisies deviennent des liens ;
// - `Markdown` apporte `editor.getMarkdown()` et `contentType: "markdown"`.
//
// Une fonction, pas une constante : chaque éditeur reçoit ses propres instances.
export function createRichTextExtensions() {
  return [
    StarterKit.configure({
      underline: false,
      heading: { levels: [...RICH_TEXT_HEADING_LEVELS] },
      link: { openOnClick: false, autolink: true },
    }),
    Markdown,
  ]
}
