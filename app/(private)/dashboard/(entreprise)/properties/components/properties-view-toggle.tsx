import { LayoutGridIcon, Table2Icon } from "lucide-react"

import { PROPERTY } from "@/constants/property"
import { cn } from "@/lib/utils"

import type { PropertyView } from "../types/property"

const BUTTON =
  "grid h-full w-[34px] place-items-center rounded-[7px] outline-none focus-visible:shadow-lux-focus max-sm:w-auto max-sm:flex-1"

const VIEWS = [
  { value: "tableau", label: PROPERTY.view.table, icon: Table2Icon },
  { value: "cartes", label: PROPERTY.view.cards, icon: LayoutGridIcon },
] as const satisfies readonly {
  value: PropertyView
  label: string
  icon: typeof Table2Icon
}[]

// Le sélecteur de vue de la barre d'outils (maquette `AnFDH`) : un cadre de 38 px à deux boutons-icônes de
// 34 px, tableau et cartes. Actif : fond et icône or ; inactif : icône `lux-muted`. `aria-pressed` dit la vue
// active. La vue est dans l'URL (`?vue=`) : le lien partagé rouvre la même vue.
export function PropertiesViewToggle({
  value,
  onValueChange,
  className,
}: {
  value: PropertyView
  onValueChange: (value: PropertyView) => void
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={PROPERTY.view.label}
      className={cn(
        "flex h-[38px] items-center gap-0.5 rounded-[10px] border border-lux-cream/12 bg-lux-surface-1 p-[3px]",
        className
      )}
    >
      {VIEWS.map(({ value: view, label, icon: Icon }) => {
        const active = view === value
        return (
          <button
            key={view}
            type="button"
            aria-label={label}
            aria-pressed={active}
            title={label}
            onClick={() => onValueChange(view)}
            className={cn(
              BUTTON,
              active
                ? "bg-lux-gold/16 text-lux-gold"
                : "text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream"
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
