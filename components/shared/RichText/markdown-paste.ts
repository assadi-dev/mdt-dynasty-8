// Le texte collé a-t-il l'air d'être du Markdown ? Un texte brut sans la moindre syntaxe se colle tel quel ; sinon
// `RichTextEditor` le lit comme du Markdown (un titre `#`, une liste, `**gras**`, un lien `[x](url)`, une citation…).
const MARKDOWN_PATTERNS = [
  /^#{1,6}\s+\S/m, // titre
  /^\s*[-*+]\s+\S/m, // liste à puces
  /^\s*\d+[.)]\s+\S/m, // liste numérotée
  /^\s*>\s?\S/m, // citation
  /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/m, // filet
  /^\s*```/m, // bloc de code
  /(\*\*|__)(?=\S)[^\n]+?\S\1/, // gras
  /(?<![*\w])\*(?=\S)[^\n*]+?\S\*(?![*\w])/, // italique
  /~~(?=\S)[^\n]+?\S~~/, // barré
  /\[[^\]\n]+\]\([^)\s]+\)/, // lien
]

export function looksLikeMarkdown(text: string): boolean {
  return MARKDOWN_PATTERNS.some((pattern) => pattern.test(text))
}
