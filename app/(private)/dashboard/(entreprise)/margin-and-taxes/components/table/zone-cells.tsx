import { ZONE } from "@/constants/zone"
import type { Zone } from "@/features/zones/dto/schema"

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
        <span className="truncate text-[13px] font-semibold text-lux-cream">
          {zone.name}
        </span>
        <span className="max-w-[320px] truncate text-[11px] text-lux-muted">
          {zone.description ?? ZONE.noValue}
        </span>
      </div>
    </div>
  )
}
