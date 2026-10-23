"use client"

import {
  CheckCheckIcon,
  LinkIcon,
  ListFilterIcon,
  PlusIcon,
  SquareCheckIcon,
  XIcon,
} from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Button } from "@/components/ui/button"
import { LINK } from "@/constants/link"

import { toCountLabel } from "../services/links.utils"

// Les deux boutons contourés de la barre (« Sélectionner » / « Annuler », « Tout sélectionner »).
const OUTLINE_BUTTON =
  "h-[38px] flex-1 gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 sm:flex-none dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8"

// Le menu de type : « Tous », « Agence », « Personnel ». Dans l'URL, `isPublic` absent, `true` ou `false`.
const ALL = "all"
const AGENCY = "agency"
const PERSONAL = "personal"

const TYPE_ITEMS = [
  { value: ALL, label: LINK.filter.all },
  { value: AGENCY, label: LINK.scope.agency },
  { value: PERSONAL, label: LINK.scope.personal },
]

const toTypeValue = (isPublic: boolean | null) =>
  isPublic === null ? ALL : isPublic ? AGENCY : PERSONAL
const toIsPublic = (value: string) => (value === ALL ? null : value === AGENCY)

// La barre d'outils de la maquette : recherche et menu de type à gauche, la pastille « 9 liens »,
// « Sélectionner » et « Ajouter un lien » à droite. Sous `sm`, tout s'empile sur la largeur, les
// boutons à parts égales.
// Le seul bouton or plein de la page est « Ajouter un lien ». « Sélectionner » active le mode
// sélection (les cartes personnelles se cochent au lieu d'ouvrir le lien) et devient « Annuler » tant
// qu'il est actif ; « Ajouter un lien » est alors remplacé par « Tout sélectionner », qui coche tous
// les liens personnels de la page affichée (et devient « Tout désélectionner » quand ils le sont).
export function LinksToolbar({
  search,
  onSearchChange,
  isPublic,
  onIsPublicChange,
  total,
  selecting,
  onToggleSelecting,
  allSelected,
  hasSelectable,
  onToggleSelectAll,
  canSelect,
  canCreate,
  onCreate,
}: {
  search: string
  onSearchChange: (search: string) => void
  // Le filtre de type : `null` tous les liens, `true` ceux de l'agence, `false` les personnels.
  isPublic: boolean | null
  onIsPublicChange: (isPublic: boolean | null) => void
  // Le nombre de liens qui correspondent à la recherche ; `null` tant que la liste charge.
  total: number | null
  selecting: boolean
  onToggleSelecting: () => void
  // Tous les liens personnels de la page affichée sont cochés ; `onToggleSelectAll` les coche tous, ou
  // les décoche tous s'ils l'étaient. `hasSelectable` : la page en a au moins un.
  allSelected: boolean
  hasSelectable: boolean
  onToggleSelectAll: () => void
  canSelect: boolean
  canCreate: boolean
  onCreate: () => void
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchField
          value={search}
          onChange={onSearchChange}
          label={LINK.search.label}
          placeholder={LINK.search.placeholder}
          className="sm:w-[380px]"
        />
        <MenuSelect
          label={LINK.filter.label}
          icon={ListFilterIcon}
          items={TYPE_ITEMS}
          value={toTypeValue(isPublic)}
          onValueChange={(value) => onIsPublicChange(toIsPublic(value))}
          className="w-full sm:w-auto"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
        {total === null ? null : (
          <span className="flex items-center gap-2 rounded-full border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-2 text-[12.5px] font-semibold text-lux-cream">
            <LinkIcon aria-hidden="true" className="size-3.5 text-lux-gold" />
            {toCountLabel(total)}
          </span>
        )}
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
            {selecting ? LINK.button.cancelSelect : LINK.button.select}
          </Button>
        ) : null}
        {selecting ? (
          <Button
            type="button"
            variant="outline"
            disabled={!hasSelectable}
            onClick={onToggleSelectAll}
            className={OUTLINE_BUTTON}
          >
            <CheckCheckIcon className="size-[15px]" />
            {allSelected ? LINK.button.deselectAll : LINK.button.selectAll}
          </Button>
        ) : canCreate ? (
          <Button
            type="button"
            onClick={onCreate}
            className="h-[38px] flex-1 gap-2 rounded-[10px] px-3.5 text-[13.5px] font-semibold sm:flex-none sm:px-4"
          >
            <PlusIcon className="size-4" />
            {LINK.button.create}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
