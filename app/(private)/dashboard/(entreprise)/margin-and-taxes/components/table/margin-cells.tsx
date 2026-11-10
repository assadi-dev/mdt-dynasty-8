import { KeyIcon, MapPinIcon, TagIcon } from "lucide-react"

import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import { formatSignedPercent } from "../../services/charges.utils"
import { OPERATOR_TONES } from "../charge-tone"

// Le médaillon du sens (icône sur fond teinté), le nom et, en vue mobile seulement, le sens en mot : la
// colonne « Sens » est masquée sous `sm`, et la couleur ne doit pas être seule à le dire. La ligne
// choisie pour le simulateur passe le nom à l'or (`data-active`, posé par `DataTable`).
export function MarginIdentityCell({ margin }: { margin: TransactionType }) {
  const tone = OPERATOR_TONES[margin.operator]

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "grid size-[34px] shrink-0 place-items-center rounded-[9px]",
          tone.soft
        )}
      >
        <tone.icon className={cn("size-4", tone.text)} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-lux-cream group-data-[active=true]/row:text-lux-gold-soft">
          {margin.name}
        </span>
        <span className={cn("text-[11px] sm:hidden", tone.text)}>
          {MARGIN.operator[margin.operator]}
        </span>
      </div>
    </div>
  )
}

// La pastille du sens : l'icône et le mot, dans la couleur du sens.
export function OperatorBadge({
  operator,
}: {
  operator: TransactionType["operator"]
}) {
  const tone = OPERATOR_TONES[operator]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] leading-none font-semibold",
        tone.soft,
        tone.border,
        tone.text
      )}
    >
      <tone.icon aria-hidden="true" className="size-3" />
      {MARGIN.operator[operator]}
    </span>
  )
}

// La pastille de la commercialisation : location (clé) ou vente (étiquette), en neutre — la couleur est
// réservée au sens.
export function CommercialModeBadge({
  commercialMode,
}: {
  commercialMode: TransactionType["commercialMode"]
}) {
  const Icon = commercialMode === "rental" ? KeyIcon : TagIcon

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-lux-cream/16 bg-lux-cream/8 px-2.5 py-[3px] text-[11px] leading-none font-semibold text-lux-text-soft">
      <Icon aria-hidden="true" className="size-3" />
      {MARGIN.commercialMode[commercialMode]}
    </span>
  )
}

// La pastille du secteur de la marge (repère et nom), en neutre ; « — » sans secteur. Le secteur est une
// information du tableau, pas un sens : la couleur reste au sens.
export function ZoneBadge({ zone }: { zone: TransactionType["zone"] }) {
  if (!zone) {
    return <span className="text-lux-muted">{MARGIN.noZone}</span>
  }
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-lux-cream/16 bg-lux-cream/8 px-2.5 py-[3px] text-[11px] leading-none font-semibold text-lux-text-soft">
      <MapPinIcon aria-hidden="true" className="size-3 shrink-0" />
      <span className="truncate">{zone.name}</span>
    </span>
  )
}

// « − 20 % » : le signe est écrit, la couleur le renforce.
export function PercentCell({ margin }: { margin: TransactionType }) {
  return (
    <span
      className={cn(
        "text-[13px] font-bold tabular-nums",
        OPERATOR_TONES[margin.operator].text
      )}
    >
      {formatSignedPercent(margin.value, margin.operator)}
    </span>
  )
}
