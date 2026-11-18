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

import { blockStyleOf } from "./block-style"
import { RichTextBlockStyleSelect } from "./rich-text-block-style-select"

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

// Les boutons, par groupes : le format du texte, les blocs, l'historique. Le style du bloc (titres, texte normal, petit texte)
// est un sélecteur, devant eux (`RichTextBlockStyleSelect`).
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

const Separator = () => (
  <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-current/15" />
)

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
  selectClassName,
  selectContentClassName,
}: {
  editor: Editor
  disabled?: boolean
  className?: string
  buttonClassName?: string
  selectClassName?: string
  selectContentClassName?: string
}) {
  const { actions, blockStyle } = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      blockStyle: blockStyleOf(current),
      actions: Object.fromEntries(
        ACTIONS.map((action) => [
          action.id,
          {
            active: action.isActive?.(current) ?? false,
            disabled: action.isDisabled?.(current) ?? false,
          },
        ])
      ),
    }),
  })

  return (
    <div
      role="toolbar"
      aria-label={TEXT.label}
      className={cn("flex flex-wrap items-center gap-0.5", className)}
    >
      <RichTextBlockStyleSelect
        editor={editor}
        value={blockStyle}
        disabled={disabled}
        className={selectClassName}
        contentClassName={selectContentClassName}
      />
      {GROUPS.map((group) => (
        <Fragment key={group[0].id}>
          <Separator />
          {group.map((action) => (
            <ToolbarButton
              key={action.id}
              action={action}
              state={actions[action.id]}
              editor={editor}
              disabled={disabled}
              className={buttonClassName}
            />
          ))}
        </Fragment>
      ))}
      <ToolbarButton
        action={CLEAR}
        state={actions[CLEAR.id]}
        editor={editor}
        disabled={disabled}
        className={cn("ml-auto", buttonClassName)}
      />
    </div>
  )
}
