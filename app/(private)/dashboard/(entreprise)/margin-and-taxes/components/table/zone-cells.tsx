import Link from "next/link"

import { ZONE } from "@/constants/zone"
import { APP_PAGES } from "@/core/page-and-routes"
import type { Zone, ZoneWithUsage } from "@/features/zones/dto/schema"

import { ZONE_TONE } from "../charge-tone"

// Le médaillon du secteur (repère or), le nom et, dessous, la description tronquée sur une ligne (« — »
// sans description).
export function ZoneIdentityCell({ zone }: { zone: Zone }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={`grid size-[34px] shrink-0 place-items-center rounded-[9px] ${ZONE_TONE.soft}`}
      >
        <ZONE_TONE.icon className={`size-4 ${ZONE_TONE.text}`} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-foreground">
          {zone.name}
        </span>
        <span className="max-w-[320px] truncate text-[11px] text-muted-foreground">
          {zone.description ?? ZONE.noValue}
        </span>
      </div>
    </div>
  )
}

// Le nombre de marges qui ont le secteur (« 2 marges », « Aucune »), en lien vers l'onglet Marges filtré sur lui
// (`?zoneIds=`) : c'est par ces marges qu'on retrouve les transactions du secteur.
export function ZoneMarginsCell({ zone }: { zone: ZoneWithUsage }) {
  const count = zone.transactionTypeCount
  if (count === 0) {
    return <span className="text-muted-foreground">{ZONE.margins.none}</span>
  }
  const word = count > 1 ? ZONE.margins.many : ZONE.margins.one
  const href = `${APP_PAGES.marginAndTaxes.path}?${new URLSearchParams({ zoneIds: zone.id })}`
  return (
    <Link
      href={href}
      aria-label={`${count} ${word}, ${ZONE.margins.open} ${zone.name}`}
      className="text-[13px] font-semibold text-gold underline-offset-4 outline-none hover:text-gold-soft hover:underline focus-visible:shadow-lux-focus"
    >
      {count} {word}
    </Link>
  )
}
