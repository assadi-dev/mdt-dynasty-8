"use client"

import type { SortingState, Updater } from "@tanstack/react-table"
import { ArrowUpDownIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { CHARGES } from "@/constants/charges"

// Les tris de la vue mobile, qui n'a pas d'en-têtes de colonnes à toucher : les plus récentes
// (défaut), les plus anciennes, par nom, par pourcentage. Chacun est un champ de tri de l'API
// (`name`, `value`, `createdAt`) et une direction.
const SORTS = {
  recent: { id: "createdAt", desc: true },
  oldest: { id: "createdAt", desc: false },
  name: { id: "name", desc: false },
  value: { id: "value", desc: true },
} as const

type SortKey = keyof typeof SORTS

const ITEMS = (Object.keys(SORTS) as SortKey[]).map((key) => ({
  value: key,
  label: CHARGES.mobile.sort[key],
}))

// Le tri choisi parmi ceux de la liste ; un autre tri (par date de modification, depuis un lien) se
// lit comme le défaut.
function toSortKey(sorting: SortingState): SortKey {
  const [current] = sorting
  const match = ITEMS.find(({ value }) => {
    const sort = SORTS[value]
    return sort.id === current?.id && sort.desc === current?.desc
  })
  return match?.value ?? "recent"
}

// Le menu « Récentes » de la vue mobile : change le tri de la liste (`controls` de `useDataTable`), qui
// ramène en page 1.
export function ChargeSortMenu({
  sorting,
  onSortingChange,
}: {
  sorting: SortingState
  onSortingChange: (updater: Updater<SortingState>) => void
}) {
  const key = toSortKey(sorting)

  return (
    <MenuSelect
      label={CHARGES.mobile.sort.label}
      icon={ArrowUpDownIcon}
      items={ITEMS}
      value={key}
      onValueChange={(next) => onSortingChange([{ ...SORTS[next as SortKey] }])}
      renderValue={() => CHARGES.mobile.sort[key]}
      className="h-auto border-transparent bg-transparent px-1 text-lux-gold data-[size=default]:h-9 dark:bg-transparent"
    />
  )
}
