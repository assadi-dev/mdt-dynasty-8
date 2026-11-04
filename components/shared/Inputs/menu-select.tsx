"use client"

import type { LucideIcon } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

// Le menu des barres d'outils du back-office (maquette BO V4) : 38 px comme `SearchField`, fond
// `lux-surface-1`, icône à gauche, valeur choisie en 12,5 px, chevron à droite.
const TRIGGER =
  "gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3 text-[12.5px] font-semibold text-lux-cream data-[size=default]:h-[38px] dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3"

export type MenuSelectItem = { value: string; label: string }

// Un choix parmi `items` ; la valeur choisie s'affiche dans le menu fermé, sauf si `renderValue`
// en donne un autre texte (le tri affiche son critère, pas son sens). `label` nomme le menu pour
// les technologies d'assistance ; `className` règle la largeur (`w-full sm:w-auto` sur mobile), et
// au besoin la hauteur ou le rayon (le filtre de la Galerie du catalogue : 44 px, rayon 6). L'icône est
// facultative : sans elle, le menu n'a que sa valeur et son chevron. Les textes viennent de
// l'appelant (`constants/<entité>.ts`).
export function MenuSelect({
  label,
  icon: Icon,
  items,
  value,
  onValueChange,
  renderValue,
  className,
}: {
  label: string
  icon?: LucideIcon
  items: MenuSelectItem[]
  value: string
  onValueChange: (value: string) => void
  renderValue?: () => string
  className?: string
}) {
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => next && onValueChange(next)}
    >
      <SelectTrigger aria-label={label} className={cn(TRIGGER, className)}>
        {Icon && (
          <Icon aria-hidden="true" className="size-3.5 text-lux-muted" />
        )}
        <SelectValue>{renderValue}</SelectValue>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="end"
        className="theme-lux ring-lux-cream/12"
      >
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
