// Le « petit texte » d'un paragraphe n'existe pas en Markdown : il s'écrit avec la balise HTML `<small>`, que le paragraphe
// enveloppe entièrement (`<small>Mentions, conditions…</small>`). Les deux balises sont ici, dans un fichier sans
// dépendance, parce que trois endroits doivent s'accorder : l'éditeur et la conversion du serveur
// (`lib/tiptap-extensions.ts`) et le rendu public (`components/shared/RichText/remark-small.ts`).
export const SMALL_OPEN = "<small>"
export const SMALL_CLOSE = "</small>"
