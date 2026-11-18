"use client"

import { EditorContent } from "@tiptap/react"

import { useRichTextEditor } from "@/hooks/use-rich-text-editor"
import { cn } from "@/lib/utils"

import { RICH_TEXT_PROSE } from "./rich-text-styles"
import { RichTextToolbar } from "./rich-text-toolbar"

// Les classes qu'un habillage peut poser (`LUX_RICH_TEXT`, dans `Inputs/lux-field.ts`) : le composant reste neutre.
export type RichTextEditorClassNames = {
  root?: string
  toolbar?: string
  button?: string
  // Le sélecteur de style (son bouton, puis sa liste ouverte).
  select?: string
  selectContent?: string
  content?: string
  footer?: string
}

// Un éditeur de texte riche dont la valeur est du **Markdown** : il le lit à l'ouverture et le rend à chaque
// modification. La mise en forme se fait à la barre d'outils, au clavier (Ctrl/Cmd + B, I…) ou en Markdown : `**gras**`,
// `# titre`, `- liste`, `> citation` se transforment à la frappe, et un Markdown collé est mis en forme. Le bouton
// « Effacer le contenu » vide tout le texte (« Défaire » le rend).
//
// Contrôlé : `value` est le Markdown courant, `onChange` le reçoit à chaque frappe (`useRichTextEditor`). Brancher un
// formulaire par un `Controller` (`value={field.value}`, `onChange={field.onChange}`). Aucune limite de longueur : c'est à
// l'appelant d'en imposer une. Pour afficher le texte en lecture seule : `RichTextContent`.
export function RichTextEditor({
  value,
  onChange,
  "aria-label": ariaLabel,
  hint,
  autoFocus = false,
  disabled = false,
  classNames,
  className,
}: {
  value: string
  onChange: (markdown: string) => void
  "aria-label": string
  // Une ligne d'aide sous le texte (« Le Markdown est accepté »).
  hint?: string
  autoFocus?: boolean
  disabled?: boolean
  classNames?: RichTextEditorClassNames
  className?: string
}) {
  const editor = useRichTextEditor({
    value,
    onChange,
    ariaLabel,
    autoFocus,
    editable: !disabled,
    contentClassName: cn(
      "min-h-28 px-3.5 py-3 outline-none",
      RICH_TEXT_PROSE,
      classNames?.content
    ),
  })

  return (
    <div
      data-slot="rich-text-editor"
      aria-disabled={disabled || undefined}
      className={cn(
        "flex flex-col overflow-hidden rounded-md border border-input bg-background text-foreground transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 aria-disabled:opacity-60",
        classNames?.root,
        className
      )}
    >
      {editor ? (
        <RichTextToolbar
          editor={editor}
          disabled={disabled}
          className={cn(
            "border-b border-current/10 px-2 py-1.5",
            classNames?.toolbar
          )}
          buttonClassName={classNames?.button}
          selectClassName={classNames?.select}
          selectContentClassName={classNames?.selectContent}
        />
      ) : null}
      <EditorContent
        editor={editor}
        className="max-h-[55vh] min-h-0 overflow-y-auto"
      />
      {hint ? (
        <p
          className={cn(
            "border-t border-current/10 px-3.5 py-1.5 text-xs text-muted-foreground",
            classNames?.footer
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}
