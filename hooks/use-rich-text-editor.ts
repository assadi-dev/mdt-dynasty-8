"use client"

import { useEditor, type Editor } from "@tiptap/react"
import { useEffect, useMemo, useRef } from "react"

import { looksLikeMarkdown } from "@/components/shared/RichText/markdown-paste"
import { createRichTextExtensions } from "@/lib/tiptap-extensions"

// L'éditeur TipTap d'un texte riche **échangé en Markdown** : il lit `value` et rend le Markdown de chaque modification à
// `onChange`. C'est lui qui porte la logique de `RichTextEditor` ; le composant n'affiche que le résultat.
//
// - `value` est la source de vérité de l'appelant. Le texte que l'éditeur vient d'émettre ne le recharge pas (le curseur
//   resterait en place) ; une autre valeur (un formulaire réinitialisé) remplace le contenu ;
// - `editor` vaut `null` tant que l'éditeur n'est pas monté (`immediatelyRender: false`, pour ne rien rendre côté
//   serveur) ;
// - un texte brut collé qui ressemble à du Markdown est lu comme tel (`looksLikeMarkdown`) ; un contenu HTML collé
//   (copié d'une page) garde le comportement de TipTap.
export function useRichTextEditor({
  value,
  onChange,
  ariaLabel,
  autoFocus = false,
  editable = true,
  contentClassName,
}: {
  value: string
  onChange: (markdown: string) => void
  ariaLabel: string
  autoFocus?: boolean
  editable?: boolean
  contentClassName?: string
}): Editor | null {
  const extensions = useMemo(() => createRichTextExtensions(), [])
  const editorRef = useRef<Editor | null>(null)
  const emitted = useRef(value)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    autofocus: autoFocus ? "end" : false,
    editable,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel,
        class: contentClassName ?? "",
      },
      handlePaste: (_view, event) => {
        const current = editorRef.current
        const text = event.clipboardData?.getData("text/plain") ?? ""
        const html = event.clipboardData?.getData("text/html") ?? ""
        if (!current || html || current.isActive("codeBlock")) return false
        if (!looksLikeMarkdown(text)) return false
        current.commands.insertContent(text, { contentType: "markdown" })
        return true
      },
    },
    onCreate: ({ editor: created }) => {
      editorRef.current = created
    },
    onUpdate: ({ editor: updated }) => {
      // Sans les blancs de fin : TipTap garde un paragraphe vide après un titre ou une liste, qui sinon laisserait des
      // lignes vides à la fin du Markdown (le serveur les retire de même, `docToMarkdown`).
      const markdown = updated.getMarkdown().trim()
      emitted.current = markdown
      onChangeRef.current(markdown)
    },
  })

  useEffect(() => {
    if (!editor || value === emitted.current) return
    emitted.current = value
    editor.commands.setContent(value, {
      contentType: "markdown",
      emitUpdate: false,
    })
  }, [editor, value])

  return editor
}
