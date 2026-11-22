"use client"

import { CalculatorIcon } from "lucide-react"
import { useState } from "react"

import { NumberInput } from "@/components/shared/Inputs/number-input"
import { CHARGES } from "@/constants/charges"
import { BASE_PRICE } from "@/core/pricing"
import {
  adjustmentAmount,
  adjustPrice,
  toAdjustmentFormula,
  toFixedFormula,
  type PriceAdjustmentOperator,
  type TaxValueType,
} from "@/lib/price-adjustment"
import { cn } from "@/lib/utils"

import {
  formatDollars,
  formatPercent,
  formatSignedDollars,
  formatSignedPercent,
  formatTaxValue,
} from "../services/charges.utils"
import { OPERATOR_TONES, TAX_TONE, type ChargeTone } from "./charge-tone"

// Au-delà, la saisie n'a plus de sens pour un prix de bien (et le calcul resterait exact).
const MAX_BASE_PRICE = 100_000_000

export type SimulatorItem = {
  name: string
  // Le pourcentage entier de la marge ou de la taxe, ou le montant en dollars d'une taxe fixe.
  value: number
  // Seule une taxe a un type : absent, la valeur est un pourcentage.
  type?: TaxValueType
  // Une taxe est toujours une augmentation.
  operator: PriceAdjustmentOperator
}

// Une barre de comparaison : sa longueur est le prix rapporté au plus grand des deux (`ratio`, de 0 à
// 1). Décorative : les montants sont écrits au-dessus.
function PriceBar({
  label,
  amount,
  ratio,
  barClassName,
}: {
  label: string
  amount: number
  ratio: number
  barClassName: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground tabular-nums">
          {formatDollars(amount)}
        </span>
      </div>
      <div
        aria-hidden="true"
        className="h-2 overflow-hidden rounded-full bg-foreground/12"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300",
            barClassName
          )}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
    </div>
  )
}

// Le simulateur de la page Marges et taxes (maquette `s1MplV`) : l'effet de la ligne choisie (une marge ou une
// taxe) sur un prix que l'on saisit (400 $ au départ). Prix de base et prix final en deux barres, le
// détail (« Réduction de 20 % − 80 $ »), le total en grand, puis la formule appliquée en monospace. Il
// ne garde que le prix saisi : la ligne vient de la page, qui la choisit par un clic sur le tableau.
// Sans ligne (liste vide), il invite à en ajouter une.
export function ChargeSimulator({
  item,
  kind,
  className,
}: {
  item: SimulatorItem | null
  kind: "margin" | "tax"
  className?: string
}) {
  const [base, setBase] = useState<number | null>(BASE_PRICE)
  const texts = CHARGES.simulator[kind]
  const price = base ?? 0

  const tone: ChargeTone =
    kind === "tax" || !item ? TAX_TONE : OPERATOR_TONES[item.operator]
  // Une taxe fixe ajoute son montant tel quel ; sinon la valeur est un pourcentage du prix (marge ou taxe).
  const fixed = kind === "tax" && item?.type === "fixed"
  const amount = !item
    ? 0
    : fixed
      ? item.value
      : adjustmentAmount(price, item.value)
  const total = !item
    ? price
    : fixed
      ? price + amount
      : adjustPrice(price, item.value, item.operator)
  const scale = Math.max(price, total, 1)

  return (
    <aside
      aria-label={CHARGES.simulator.title}
      className={cn(
        "flex flex-col gap-[18px] rounded-xl border border-foreground/12 bg-card p-5",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-primary/16 text-gold"
        >
          <CalculatorIcon className="size-[17px]" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[15px] font-bold text-foreground">
            {CHARGES.simulator.title}
          </h2>
          <p className="text-[11.5px] text-muted-foreground">{texts.subtitle}</p>
        </div>
      </div>

      {item ? (
        <>
          <div className="flex flex-col gap-2">
            <span className="text-[9.5px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
              {texts.selected}
            </span>
            <div className="flex items-center gap-2.5 rounded-[10px] border border-primary/30 bg-primary/8 px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-gold-soft">
                {item.name}
              </span>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] leading-none font-bold",
                  tone.soft,
                  tone.border,
                  tone.text
                )}
              >
                {kind === "margin" ? (
                  <tone.icon aria-hidden="true" className="size-3" />
                ) : null}
                {kind === "margin"
                  ? formatSignedPercent(item.value, item.operator)
                  : formatTaxValue({
                      value: item.value,
                      type: item.type ?? "percent",
                    })}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="charge-simulator-base"
              className="text-[11.5px] font-semibold text-muted-foreground"
            >
              {CHARGES.simulator.base}
            </label>
            <NumberInput
              id="charge-simulator-base"
              value={base}
              onValueChange={setBase}
              min={0}
              max={MAX_BASE_PRICE}
              step={1}
              suffix={CHARGES.simulator.unit}
              format={{ maximumFractionDigits: 0 }}
              className="h-[42px] rounded-[9px] border-foreground/12 bg-foreground/8 px-3 focus-within:border-ring/50 focus-within:shadow-lux-focus focus-within:ring-0"
              inputClassName="text-[15px] font-semibold text-foreground"
            />
          </div>

          <div className="flex flex-col gap-3">
            <PriceBar
              label={CHARGES.simulator.base}
              amount={price}
              ratio={price / scale}
              barClassName="bg-foreground/30"
            />
            <PriceBar
              label={texts.total}
              amount={total}
              ratio={total / scale}
              barClassName={tone.bar}
            />
          </div>

          <dl className="flex flex-col gap-2.5 text-[12.5px]">
            <div className="flex items-baseline justify-between">
              <dt className="text-muted-foreground">{CHARGES.simulator.base}</dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {formatDollars(price)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">
                {kind === "margin"
                  ? `${CHARGES.simulator.margin[item.operator]} ${formatPercent(item.value)}`
                  : `${item.name} · ${formatTaxValue({ value: item.value, type: item.type ?? "percent" })}`}
              </dt>
              <dd className={cn("font-bold tabular-nums", tone.text)}>
                {formatSignedDollars(amount, item.operator)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-foreground/12 pt-3">
              <dt className="text-[13px] font-semibold text-foreground">
                {texts.total}
              </dt>
              <dd
                aria-live="polite"
                className="text-2xl font-bold text-gold tabular-nums"
              >
                {formatDollars(total)}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-1.5 rounded-lg bg-foreground/8 px-3 py-2.5">
            <span className="text-[9px] font-bold tracking-[0.08em] text-meta uppercase">
              {CHARGES.simulator.formula}
            </span>
            <code className="font-mono text-[11.5px] break-words text-gold-soft">
              {fixed
                ? toFixedFormula(price, item.value)
                : toAdjustmentFormula(price, item.value, item.operator)}
            </code>
          </div>
        </>
      ) : (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {CHARGES.simulator.empty}
        </p>
      )}
    </aside>
  )
}
