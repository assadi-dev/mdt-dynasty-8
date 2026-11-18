"use client"

import type { Editor } from "@tiptap/react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RICH_TEXT } from "@/constants/rich-text"
import { cn } from "@/lib/utils"

import { applyBlockStyle, BLOCK_STYLES, type BlockStyle } from "./block-style"

const TEXT = RICH_TEXT.blockStyle

const ITEMS = BLOCK_STYLES.map((style) => ({
  value: style,
  label: TEXT[style],
}))

// Le sélecteur de style de la barre d'outils : les six titres, le texte normal et le petit texte. Il montre le style du bloc
// sous le curseur (`value`, lu par la barre à chaque transaction) et l'applique au choix. La zone de saisie reprend le focus
// à la fermeture de la liste (`finalFocus`) : Base UI le rendrait sinon au sélecteur, et la frappe suivante irait dans le
// vide.
export function RichTextBlockStyleSelect({
  editor,
  value,
  disabled = false,
  className,
  contentClassName,
}: {
  editor: Editor
  value: BlockStyle
  disabled?: boolean
  className?: string
  contentClassName?: string
}) {
  return (
    <Select
      items={ITEMS}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next) applyBlockStyle(editor.chain().focus(), next).run()
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label={TEXT.label}
        title={TEXT.label}
        className={cn("w-34 shrink-0", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        finalFocus={() => editor.view.dom}
        className={cn("min-w-40", contentClassName)}
      >
        {ITEMS.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
