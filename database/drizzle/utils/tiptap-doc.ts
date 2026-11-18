// Le document d'un éditeur TipTap (`editor.getJSON()`), tel que la base le garde en `jsonb` : la description d'un
// bien en est un. Défini ici (et non importé de `features/` ou `lib/`) : le schéma Drizzle s'en sert pour typer la
// colonne et pour sa valeur par défaut.
export type TipTapMark = { type: string; attrs?: Record<string, unknown> }

export type TipTapNode = {
  type: string
  attrs?: Record<string, unknown>
  content?: TipTapNode[]
  marks?: TipTapMark[]
  text?: string
}

export type TipTapDoc = { type: "doc"; content: TipTapNode[] }

// Le document d'un éditeur vide : la valeur par défaut d'une colonne de description. Un paragraphe vide, comme TipTap.
export const EMPTY_TIPTAP_DOC: TipTapDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
}
