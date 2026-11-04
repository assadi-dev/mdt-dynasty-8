"use client"

import type { Control, FieldPath, FieldValues } from "react-hook-form"

import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { NumberField } from "@/components/shared/Inputs/number-field"

// Le cadre d'un champ de saisie des fenêtres (`LUX_FIELD`), pour le groupe du champ numérique : le halo or suit
// le focus de l'intérieur.
const FRAME =
  "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0"

// Un montant entier en dollars, branché sur React Hook Form : le champ numérique et son « $ ». C'est la valeur
// d'une taxe fixe, ajoutée telle quelle au prix (le pourcentage, lui, a `PercentField` et son curseur).
export function AmountField<TValues extends FieldValues>({
  control,
  name,
  label,
  unit,
  max,
  required,
}: {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  unit: string
  max: number
  required?: boolean
}) {
  return (
    <NumberField
      control={control}
      name={name}
      label={label}
      required={required}
      min={0}
      max={max}
      step={1}
      suffix={unit}
      format={{ maximumFractionDigits: 0 }}
      labelClassName={LUX_FIELD.labelClassName}
      errorClassName={LUX_FIELD.errorClassName}
      className={FRAME}
      inputClassName="text-[17px] font-semibold"
    />
  )
}
