"use client"

import {
  CheckCheckIcon,
  ListFilterIcon,
  PlusIcon,
  SquareCheckIcon,
  XIcon,
} from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"

// Les deux boutons contourés de la barre (« Sélectionner » / « Annuler », « Tout sélectionner »).
const OUTLINE_BUTTON =
  "h-[38px] flex-1 gap-2 rounded-[10px] border-foreground/12 bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-foreground/8 sm:flex-none dark:border-foreground/12 dark:bg-card dark:hover:bg-foreground/8"

// Le menu d'état : « Tous », « Actif », « Décédé ». Dans l'URL, `isDead` absent, `false` ou `true`.
const ALL = "all"
const ALIVE = "alive"
const DEAD = "dead"

const STATE_ITEMS = [
  { value: ALL, label: CLIENT.filter.all },
  { value: ALIVE, label: CLIENT.status.alive },
  { value: DEAD, label: CLIENT.status.dead },
]

const toStateValue = (isDead: boolean | null) =>
  isDead === null ? ALL : isDead ? DEAD : ALIVE
const toIsDead = (value: string) => (value === ALL ? null : value === DEAD)

// La barre d'outils de la maquette : recherche et menu d'état à gauche, « Sélectionner » et
// « Ajouter » à droite. Sous `sm`, la recherche, le menu, puis les deux boutons occupent toute la
// largeur, les boutons à parts égales.
// Le seul bouton or plein de la page est « Ajouter ». « Sélectionner » active le mode sélection
// (les cartes se cochent au lieu d'ouvrir la fiche) et devient « Annuler » tant qu'il est actif ;
// « Ajouter » est alors remplacé par « Tout sélectionner », qui coche toute la page affichée (et
// devient « Tout désélectionner », pour cette page, quand elle l'est). Les autres pages ne bougent pas.
export function ClientsToolbar({
  search,
  onSearchChange,
  isDead,
  onIsDeadChange,
  selecting,
  onToggleSelecting,
  allSelected,
  onToggleSelectAll,
  canSelect,
  canCreate,
  onCreate,
}: {
  search: string
  onSearchChange: (search: string) => void
  // Le filtre d'état : `null` pour tous les clients, `false` les actifs, `true` les décédés.
  isDead: boolean | null
  onIsDeadChange: (isDead: boolean | null) => void
  selecting: boolean
  onToggleSelecting: () => void
  // Tous les clients de la page affichée sont cochés ; `onToggleSelectAll` les coche tous, ou les
  // décoche tous s'ils l'étaient (ceux de cette page seulement).
  allSelected: boolean
  onToggleSelectAll: () => void
  canSelect: boolean
  canCreate: boolean
  onCreate: () => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchField
          value={search}
          onChange={onSearchChange}
          label={CLIENT.search.label}
          placeholder={CLIENT.search.placeholder}
          className="sm:w-[380px]"
        />
        <MenuSelect
          label={CLIENT.filter.label}
          icon={ListFilterIcon}
          items={STATE_ITEMS}
          value={toStateValue(isDead)}
          onValueChange={(value) => onIsDeadChange(toIsDead(value))}
          className="w-full sm:w-auto"
        />
      </div>

      <div className="flex w-full items-center gap-3 sm:w-auto">
        {canSelect ? (
          <Button
            type="button"
            variant="outline"
            aria-pressed={selecting}
            onClick={onToggleSelecting}
            className={OUTLINE_BUTTON}
          >
            {selecting ? (
              <XIcon className="size-[15px]" />
            ) : (
              <SquareCheckIcon className="size-[15px]" />
            )}
            {selecting ? CLIENT.button.cancelSelect : CLIENT.button.select}
          </Button>
        ) : null}
        {selecting ? (
          <Button
            type="button"
            variant="outline"
            onClick={onToggleSelectAll}
            className={OUTLINE_BUTTON}
          >
            <CheckCheckIcon className="size-[15px]" />
            {allSelected ? CLIENT.button.deselectAll : CLIENT.button.selectAll}
          </Button>
        ) : canCreate ? (
          <Button
            type="button"
            onClick={onCreate}
            className="h-[38px] flex-1 gap-2 rounded-[10px] px-3.5 text-[13.5px] font-semibold sm:flex-none sm:px-4"
          >
            <PlusIcon className="size-4" />
            {CLIENT.button.create}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
