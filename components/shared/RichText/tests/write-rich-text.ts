import { act } from "@testing-library/react"
import type { Editor } from "@tiptap/react"

// Pour les tests : remplace le contenu d'un `RichTextEditor` par ce Markdown, comme une saisie de l'utilisateur
// (`onUpdate`, donc `onChange`, partent). `textbox` est la zone de saisie de l'éditeur (`role="textbox"`) : TipTap pose
// son éditeur sur ce nœud (`dom.editor`). jsdom ne sait pas taper dans un `contenteditable`, d'où ce passage.
export async function writeRichText(textbox: HTMLElement, markdown: string) {
  const editor = (textbox as HTMLElement & { editor?: Editor }).editor
  if (!editor) {
    throw new Error("Ce nœud n'est pas la zone de saisie d'un éditeur TipTap.")
  }
  await act(async () => {
    editor.commands.setContent(markdown, {
      contentType: "markdown",
      emitUpdate: true,
    })
  })
}
