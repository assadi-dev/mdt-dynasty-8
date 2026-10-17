"use client"

import { PlusIcon, SearchIcon, SquareCheckIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
      <div className="relative w-full sm:w-[380px]">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-lux-muted"
        />
        <Input
          type="search"
          aria-label={CLIENT.search.label}
          placeholder={CLIENT.search.placeholder}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="h-[38px] rounded-[10px] border-lux-cream/12 bg-lux-surface-1 pr-3 pl-[37px] text-[12.5px] text-lux-cream placeholder:text-lux-muted focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1"
        />
      </div>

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
