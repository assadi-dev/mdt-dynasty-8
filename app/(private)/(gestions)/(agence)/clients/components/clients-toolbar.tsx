"use client"

import { PlusIcon, SquareCheckIcon, XIcon } from "lucide-react"

import { SearchField } from "@/components/shared/Inputs/search-field"
import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"

// La barre d'outils de la maquette : recherche à gauche, « Sélectionner » et « Ajouter » à droite.
// Le seul bouton or plein de la page est « Ajouter ». « Sélectionner » active le mode sélection
// (les cartes se cochent au lieu d'ouvrir la fiche) et devient « Annuler » tant qu'il est actif.
export function ClientsToolbar({
  search,
  onSearchChange,
  selecting,
  onToggleSelecting,
  canSelect,
  canCreate,
  onCreate,
}: {
  search: string
  onSearchChange: (search: string) => void
  selecting: boolean
  onToggleSelecting: () => void
  canSelect: boolean
  canCreate: boolean
  onCreate: () => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <SearchField
        value={search}
        onChange={onSearchChange}
        label={CLIENT.search.label}
        placeholder={CLIENT.search.placeholder}
        className="sm:w-[380px]"
      />

      <div className="flex items-center gap-3">
        {canSelect ? (
          <Button
            type="button"
            variant="outline"
            aria-pressed={selecting}
            onClick={onToggleSelecting}
            className="h-[38px] gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8"
          >
            {selecting ? (
              <XIcon className="size-[15px]" />
            ) : (
              <SquareCheckIcon className="size-[15px]" />
            )}
            {selecting ? CLIENT.button.cancelSelect : CLIENT.button.select}
          </Button>
        ) : null}
        {canCreate ? (
          <Button
            type="button"
            onClick={onCreate}
            className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold"
          >
            <PlusIcon className="size-4" />
            {CLIENT.button.create}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
