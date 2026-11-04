"use client"

import { ArrowRightIcon, CalculatorIcon } from "lucide-react"

import { CHARGES } from "@/constants/charges"
import { BASE_PRICE } from "@/core/pricing"
import {
  adjustmentAmount,
  adjustPrice,
  toAdjustmentFormula,
  type PriceAdjustmentOperator,
} from "@/lib/price-adjustment"
import { cn } from "@/lib/utils"

import { formatDollars, formatSignedDollars } from "../services/charges.utils"
import { OPERATOR_TONES } from "./charge-tone"

// L'aperçu d'un formulaire (maquette `o9VV7`) : l'effet du pourcentage saisi sur un bien à
// `BASE_PRICE`, « 400 $ → 320 $ » et l'écart, puis la formule. Il se met à jour à chaque
// frappe. Sans pourcentage ou sans sens (une marge n'en a pas tant qu'aucune carte n'est cochée), il
// invite à saisir. Une taxe est toujours une augmentation.
export function AdjustmentPreview({
  value,
  operator,
}: {
  value: number | null | undefined
  operator: PriceAdjustmentOperator | "" | undefined
}) {
  const ready = typeof value === "number" && Boolean(operator)
  const tone = operator ? OPERATOR_TONES[operator] : null

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-xl border border-lux-gold/30 bg-lux-gold/8 p-3.5"
    >
      <div className="flex items-center gap-2">
        <CalculatorIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-lux-gold"
        />
        <span className="flex-1 text-[10px] font-bold tracking-[0.08em] text-lux-gold uppercase">
          {CHARGES.preview.title}
        </span>
        <span className="text-xs text-lux-muted">
          {CHARGES.preview.for} {formatDollars(BASE_PRICE)}
        </span>
      </div>

      {ready && operator ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[15px] font-medium text-lux-muted">
              {formatDollars(BASE_PRICE)}
            </span>
            <ArrowRightIcon
              aria-hidden="true"
              className="size-4 text-lux-muted"
            />
            <span className="text-2xl font-bold text-lux-gold">
              {formatDollars(adjustPrice(BASE_PRICE, value, operator))}
            </span>
            {tone ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11.5px] leading-none font-bold",
                  tone.soft,
                  tone.border,
                  tone.text
                )}
              >
                {formatSignedDollars(
                  adjustmentAmount(BASE_PRICE, value),
                  operator
                )}
              </span>
            ) : null}
          </div>
          <code className="font-mono text-[11.5px] text-lux-gold-soft">
            {toAdjustmentFormula(BASE_PRICE, value, operator)}
          </code>
        </>
      ) : (
        <p className="text-xs text-lux-muted">{CHARGES.preview.empty}</p>
      )}
    </div>
  )
}
