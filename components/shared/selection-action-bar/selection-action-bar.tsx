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
// Rendue dans un portail hors du shell `` : elle reprend la classe. Flottante et centrée, elle
// ne dépasse jamais la largeur de l'écran : compteur et actions passent à la ligne en vue mobile.
// `offPageCount` : combien de ces éléments ne sont pas sur la page affichée (la sélection d'un tableau couvre
// toutes les pages) ; le dire évite d'agir sur des lignes oubliées.
export function SelectionActionBar({
  selectedCount,
  offPageCount = 0,
  onClear,
  children,
}: {
  selectedCount: number
  offPageCount?: number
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
      className="w-max max-w-[calc(100vw-1rem)] flex-wrap justify-center border-foreground/12 bg-card text-foreground shadow-lux-nav"
    >
      <ActionBarSelection className="border-foreground/12 sm:text-nowrap">
        <span>
          {selectedCount} {selectedCount > 1 ? selection.many : selection.one}
          {offPageCount > 0 ? (
            <span className="text-meta">
              , {selection.among} {offPageCount}{" "}
              {offPageCount > 1
                ? selection.onOtherPages
                : selection.onAnotherPage}
            </span>
          ) : null}
        </span>
        <ActionBarSeparator />
        <ActionBarClose aria-label={selection.clear}>
          <XIcon />
        </ActionBarClose>
      </ActionBarSelection>
      <ActionBarGroup className="flex-wrap justify-center">
        {children}
      </ActionBarGroup>
    </ActionBar>
  )
}
