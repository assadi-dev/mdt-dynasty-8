import { cn } from "cn"

import { AGENCY_HOURS } from "../../lib/agency-hours"

type UtilityLineProps = { className?: string }

// Ligne au-dessus de la navbar : horaires + téléphone. Non sticky, disparaît au scroll
// (GlassNavbar la masque). Pas de switch FR/EN : retiré le 04/11/2026, aucun système de
// langue dans le projet (cf. maquette/decisions/accueil-catalogue.md §9).
export function UtilityLine({ className }: UtilityLineProps) {
  return (
    <div
      className={cn(
        "hidden items-center justify-between font-lux-body text-[10px] text-lux-text-dim md:flex",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span aria-hidden className="size-1.5 rounded-full bg-lux-gold" />
        <span className="uppercase">
          Agence ouverte {AGENCY_HOURS.range} · {AGENCY_HOURS.weeklyNote}
        </span>
      </div>
      <span>+33 4 93 00 08 08</span>
    </div>
  )
}
