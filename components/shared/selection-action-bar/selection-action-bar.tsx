"use client"

import { XIcon } from "lucide-react"

import {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarSelection,
  ActionBarSeparator,
} from "@/components/ui/action-bar"
import { LIST } from "@/constants/list"

// Barre flottante des actions groupées (cf. `decisions/action-bar.md`) : elle apparaît dès
// qu'un élément est coché, avec leur nombre et une croix pour tout désélectionner.
// `children` : les actions (`ActionBarItem`), une par fichier de `components/selection-actions/`.
// Rendue dans un portail hors du shell `theme-lux` : elle reprend la classe.
export function SelectionActionBar({
  selectedCount,
  onClear,
  children,
}: {
  selectedCount: number
  onClear: () => void
  children: React.ReactNode
}) {
  const { selection } = LIST

  return (
    <ActionBar
      open={selectedCount > 0}
      onOpenChange={(open) => {
        if (!open) onClear()
      }}
      className="theme-lux border-lux-cream/12 bg-lux-surface-1 text-lux-cream shadow-lux-nav"
    >
      <ActionBarSelection className="border-lux-cream/12 text-nowrap">
        {selectedCount} {selectedCount > 1 ? selection.many : selection.one}
        <ActionBarSeparator />
        <ActionBarClose aria-label={selection.clear}>
          <XIcon />
        </ActionBarClose>
      </ActionBarSelection>
      <ActionBarGroup>{children}</ActionBarGroup>
    </ActionBar>
  )
}
