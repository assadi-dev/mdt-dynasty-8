import { LayoutGridIcon, Table2Icon } from "lucide-react"

import { PROPERTY } from "@/constants/property"
import { cn } from "@/lib/utils"

const BUTTON =
  "grid h-full w-[34px] place-items-center rounded-[7px] outline-none focus-visible:shadow-lux-focus max-sm:w-auto max-sm:flex-1"

// Le sélecteur de vue de la barre d'outils (maquette `AnFDH`) : un cadre de 38 px à deux boutons-icônes de
// 34 px, tableau et cartes. Actif : fond et icône or ; inactif : icône `lux-muted`.
//
// Seule la vue tableau existe pour l'instant (la vue cartes, `dx49z`, vient ensuite) : son bouton est
// désactivé et le tableau reste la vue active.
export function PropertiesViewToggle({ className }: { className?: string }) {
  return (
    <div
      role="group"
      aria-label={PROPERTY.view.label}
      className={cn(
        "flex h-[38px] items-center gap-0.5 rounded-[10px] border border-lux-cream/12 bg-lux-surface-1 p-[3px]",
        className
      )}
    >
      <button
        type="button"
        aria-label={PROPERTY.view.table}
        aria-pressed="true"
        title={PROPERTY.view.table}
        className={cn(BUTTON, "bg-lux-gold/16 text-lux-gold")}
      >
        <Table2Icon aria-hidden="true" className="size-4" />
      </button>
      <button
        type="button"
        aria-label={PROPERTY.view.cards}
        aria-pressed="false"
        title={PROPERTY.view.cardsSoon}
        disabled
        className={cn(BUTTON, "text-lux-muted disabled:cursor-not-allowed")}
      >
        <LayoutGridIcon aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}
