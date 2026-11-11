"use client"

import { MinusIcon, PlusIcon } from "lucide-react"
import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { NumberInput } from "@/components/shared/Inputs/number-input"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { CHARGES } from "@/constants/charges"
import { cn } from "@/lib/utils"

const MIN = 0
const MAX = 100

// Le cadre d'un champ de saisie des fenêtres (`LUX_FIELD`), pour le groupe du champ numérique : le
// halo or suit le focus de l'intérieur.
const FRAME =
  "h-11 w-[136px] shrink-0 sm:h-9 max-sm:h-12 max-sm:w-auto max-sm:flex-1 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream focus-within:border-lux-gold/50 focus-within:shadow-lux-focus focus-within:ring-0"

// Un bouton − ou + de 48 px, pour le doigt : visible seulement sous `sm` (dès `sm`, le champ numérique a
// ses flèches au clavier et le curseur).
function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-12 shrink-0 rounded-xl border-lux-cream/12 bg-transparent text-lux-cream hover:bg-lux-cream/8 sm:hidden dark:border-lux-cream/12 dark:bg-transparent dark:hover:bg-lux-cream/8"
    >
      {children}
    </Button>
  )
}

// Un pourcentage entier de 0 à 100, branché sur React Hook Form : le champ numérique (avec son signe
// et son « % ») et, à côté, un curseur qui règle la même valeur. La valeur du formulaire est un
// `number | null` (vide : `null`). `sign` précède le chiffre (« − » pour une réduction), `signClassName`
// le colore.
export function PercentField<TValues extends FieldValues>({
  control,
  name,
  label,
  unit,
  sign,
  signClassName,
  required,
}: {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  unit: string
  sign?: string
  signClassName?: string
  required?: boolean
}) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const value: number | null = field.value ?? null

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={id}
              required={required}
              className={LUX_FIELD.labelClassName}
            >
              {label}
            </FieldLabel>

            {/* Dès `sm` : le champ et le curseur côte à côte. Dessous (feuille du bas) : le champ entre deux
                boutons − / + de 48 px, et le curseur sur toute la largeur en dessous. */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-4 sm:flex-nowrap">
              <div className="flex items-center gap-2.5 max-sm:w-full">
                <StepButton
                  label={CHARGES.mobile.stepperMinus}
                  disabled={(value ?? MIN) <= MIN}
                  onClick={() =>
                    field.onChange(Math.max(MIN, (value ?? MIN) - 1))
                  }
                >
                  <MinusIcon className="size-[18px]" />
                </StepButton>
                <NumberInput
                  id={id}
                  name={field.name}
                  value={value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  min={MIN}
                  max={MAX}
                  step={1}
                  prefix={sign}
                  prefixClassName={cn("text-lg font-bold", signClassName)}
                  suffix={unit}
                  suffixClassName="text-sm"
                  invalid={!!message}
                  aria-required={required}
                  aria-describedby={message ? errorId : undefined}
                  className={FRAME}
                  inputClassName="text-[17px] font-semibold"
                />
                <StepButton
                  label={CHARGES.mobile.stepperPlus}
                  disabled={(value ?? MIN) >= MAX}
                  onClick={() =>
                    field.onChange(Math.min(MAX, (value ?? MIN) + 1))
                  }
                >
                  <PlusIcon className="size-[18px]" />
                </StepButton>
              </div>
              <Slider
                value={[value ?? MIN]}
                onValueChange={(next) =>
                  field.onChange(Array.isArray(next) ? next[0] : next)
                }
                min={MIN}
                max={MAX}
                step={1}
                aria-label={label}
                className="min-w-0 flex-1 max-sm:basis-full"
              />
            </div>

            <FieldError
              id={errorId}
              message={message}
              className={LUX_FIELD.errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
