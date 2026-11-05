"use client"

import { EyeIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { PROPERTY_TYPE } from "@/constants/property-type"

// Le menu « Visibilité » : « Tous les types », « Visibles », « Masqués ». Dans l'URL, `isVisible` absent,
// `true` ou `false`.
const ALL = "all"
const VISIBLE = "visible"
const HIDDEN = "hidden"

const ITEMS = [
  { value: ALL, label: PROPERTY_TYPE.filter.visibility.all },
  { value: VISIBLE, label: PROPERTY_TYPE.filter.visibility.visible },
  { value: HIDDEN, label: PROPERTY_TYPE.filter.visibility.hidden },
]

const toValue = (isVisible: boolean | null) =>
  isVisible === null ? ALL : isVisible ? VISIBLE : HIDDEN

const toFilter = (value: string) =>
  value === VISIBLE ? true : value === HIDDEN ? false : null

export function VisibilityFilter({
  value,
  onValueChange,
}: {
  // `null` : tous les types.
  value: boolean | null
  onValueChange: (value: boolean | null) => void
}) {
  return (
    <MenuSelect
      label={PROPERTY_TYPE.filter.visibility.label}
      icon={EyeIcon}
      items={ITEMS}
      value={toValue(value)}
      onValueChange={(next) => onValueChange(toFilter(next))}
      className="w-full max-sm:col-span-2 sm:w-auto"
    />
  )
}
