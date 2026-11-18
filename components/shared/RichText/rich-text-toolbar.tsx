"use client"

import { closeHistory } from "@tiptap/pm/history"
import {
  useEditorState,
  type ChainedCommands,
  type Editor,
} from "@tiptap/react"
import {
  BoldIcon,
  EraserIcon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  Redo2Icon,
  StrikethroughIcon,
  Undo2Icon,
  type LucideIcon,
} from "lucide-react"
import { Fragment } from "react"

import { Button } from "@/components/ui/button"
import { RICH_TEXT } from "@/constants/rich-text"
import { cn } from "@/lib/utils"

type Action = {
  id: string
  label: string
  icon: LucideIcon
  // Le bouton est « enfoncé » : la sélection est déjà dans ce format. Absent pour une action sans état (défaire).
  isActive?: (editor: Editor) => boolean
  isDisabled?: (editor: Editor) => boolean
  run: (chain: ChainedCommands) => ChainedCommands
}

const TEXT = RICH_TEXT.toolbar

// Les boutons, par groupes : le format du texte, les titres, les blocs, l'historique.
const GROUPS: Action[][] = [
  [
    {
      id: "bold",
      label: TEXT.bold,
      icon: BoldIcon,
      isActive: (editor) => editor.isActive("bold"),
      run: (chain) => chain.toggleBold(),
    },
    {
      id: "italic",
      label: TEXT.italic,
      icon: ItalicIcon,
      isActive: (editor) => editor.isActive("italic"),
      run: (chain) => chain.toggleItalic(),
    },
    {
      id: "strike",
      label: TEXT.strike,
      icon: StrikethroughIcon,
      isActive: (editor) => editor.isActive("strike"),
      run: (chain) => chain.toggleStrike(),
    },
  ],
  [
    {
      id: "heading2",
      label: TEXT.heading2,
      icon: Heading2Icon,
      isActive: (editor) => editor.isActive("heading", { level: 2 }),
      run: (chain) => chain.toggleHeading({ level: 2 }),
    },
    {
      id: "heading3",
      label: TEXT.heading3,
      icon: Heading3Icon,
      isActive: (editor) => editor.isActive("heading", { level: 3 }),
      run: (chain) => chain.toggleHeading({ level: 3 }),
    },
  ],
  [
    {
      id: "bulletList",
      label: TEXT.bulletList,
      icon: ListIcon,
      isActive: (editor) => editor.isActive("bulletList"),
      run: (chain) => chain.toggleBulletList(),
    },
    {
      id: "orderedList",
      label: TEXT.orderedList,
      icon: ListOrderedIcon,
      isActive: (editor) => editor.isActive("orderedList"),
      run: (chain) => chain.toggleOrderedList(),
    },
    {
      id: "blockquote",
      label: TEXT.blockquote,
      icon: QuoteIcon,
      isActive: (editor) => editor.isActive("blockquote"),
      run: (chain) => chain.toggleBlockquote(),
    },
  ],
  [
    {
      id: "undo",
      label: TEXT.undo,
      icon: Undo2Icon,
      isDisabled: (editor) => !editor.can().undo(),
      run: (chain) => chain.undo(),
    },
    {
      id: "redo",
      label: TEXT.redo,
      icon: Redo2Icon,
      isDisabled: (editor) => !editor.can().redo(),
      run: (chain) => chain.redo(),
    },
  ],
]

// Efface tout le texte, à l'écart des boutons de mise en forme (à droite de la barre). Sans conséquence définitive :
// « Défaire » rend le texte. Refusé quand il n'y a rien à effacer.
//
// `closeHistory` : l'historique regroupe les modifications faites à moins d'une demi-seconde. Sans lui, un effacement juste
// après une frappe s'y fondrait et « Défaire » ne rendrait que le texte d'avant cette frappe.
const CLEAR: Action = {
  id: "clear",
  label: TEXT.clear,
  icon: EraserIcon,
  isDisabled: (editor) => editor.isEmpty,
  run: (chain) =>
    chain
      .command(({ tr }) => {
        closeHistory(tr)
        return true
      })
      .clearContent(true),
}

const ACTIONS = [...GROUPS.flat(), CLEAR]

type ActionState = { active: boolean; disabled: boolean }

function ToolbarButton({
  action,
  state,
  editor,
  disabled,
  className,
}: {
  action: Action
  state: ActionState
  editor: Editor
  disabled: boolean
  className?: string
}) {
  const Icon = action.icon
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={action.label}
      title={action.label}
      aria-pressed={action.isActive ? state.active : undefined}
      disabled={disabled || state.disabled}
      // Garde le focus (et la sélection) dans le texte au clic.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => action.run(editor.chain().focus()).run()}
      className={className}
    >
      <Icon />
    </Button>
  )
}

// La barre d'outils de `RichTextEditor`. Elle relit l'état de l'éditeur à chaque transaction (`useEditorState`) pour
// enfoncer le bouton du format sous le curseur et griser ce qui n'a pas lieu d'être (défaire sans historique, effacer un
// texte vide).
export function RichTextToolbar({
  editor,
  disabled = false,
  className,
  buttonClassName,
}: {
  editor: Editor
  disabled?: boolean
  className?: string
  buttonClassName?: string
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      Object.fromEntries(
        ACTIONS.map((action) => [
          action.id,
          {
            active: action.isActive?.(current) ?? false,
            disabled: action.isDisabled?.(current) ?? false,
          },
        ])
      ),
  })

  return (
    <div
      role="toolbar"
      aria-label={TEXT.label}
      className={cn("flex flex-wrap items-center gap-0.5", className)}
    >
      {GROUPS.map((group, index) => (
        <Fragment key={group[0].id}>
          {index > 0 ? (
            <span
              aria-hidden="true"
              className="mx-1 h-4 w-px shrink-0 bg-current/15"
            />
          ) : null}
          {group.map((action) => (
            <ToolbarButton
              key={action.id}
              action={action}
              state={state[action.id]}
              editor={editor}
              disabled={disabled}
              className={buttonClassName}
            />
          ))}
        </Fragment>
      ))}
      <ToolbarButton
        action={CLEAR}
        state={state[CLEAR.id]}
        editor={editor}
        disabled={disabled}
        className={cn("ml-auto", buttonClassName)}
      />
    </div>
  )
}
