import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

import { formatTaxValue } from "../../services/charges.utils"
import { TAX_TONE } from "../charge-tone"

// Le médaillon de la taxe (icône or), le nom et, dessous, la description tronquée sur une ligne (« — »
// sans description). La ligne choisie pour le simulateur passe le nom à l'or (`data-active`, posé par
// `DataTable`).
export function TaxIdentityCell({ tax }: { tax: Tax }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={`grid size-[34px] shrink-0 place-items-center rounded-[9px] ${TAX_TONE.soft}`}
      >
        <TAX_TONE.icon className={`size-4 ${TAX_TONE.text}`} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-lux-cream group-data-[active=true]/row:text-lux-gold-soft">
          {tax.name}
        </span>
        <span className="max-w-[320px] truncate text-[11px] text-lux-muted">
          {tax.description ?? TAX.noValue}
        </span>
      </div>
    </div>
  )
}

// Fixe ou Pourcentage, en pastille.
export function TaxTypeCell({ tax }: { tax: Tax }) {
  return (
    <span className="inline-flex items-center rounded-full border border-lux-cream/12 bg-lux-cream/6 px-2.5 py-1 text-[11.5px] leading-none font-semibold text-lux-text-soft">
      {TAX.type[tax.type]}
    </span>
  )
}

// La valeur selon le type : « 7 % » (pourcentage) ou « 500 $ » (montant fixe).
export function TaxRateCell({ tax }: { tax: Tax }) {
  return (
    <span className="text-[13px] font-bold tabular-nums">
      {formatTaxValue(tax)}
    </span>
  )
}
