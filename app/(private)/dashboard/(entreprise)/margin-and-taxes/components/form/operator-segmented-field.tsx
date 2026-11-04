"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { MARGIN } from "@/constants/margin"
import { TRANSACTION_OPERATORS } from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import { OPERATOR_TONES } from "../charge-tone"

// Le choix du sens en vue mobile (maquette `z2ewXv`) : un contrôle segmenté de 52 px, « Augmentation » et
// « Réduction » côte à côte, l'option choisie teintée de la couleur de son sens, et dessous la phrase
// qui explique le sens choisi. Même contrat que `ChoiceCardsField` (la valeur du champ est le sens
// choisi, vide tant qu'aucun ne l'est ; flèches pour changer d'option), pour la même valeur.
export function OperatorSegmentedField<TValues extends FieldValues>({
  control,
  name,
  label,
  required,
}: {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  required?: boolean
}) {
  const groupId = useId()
  const labelId = `${groupId}-label`
  const errorId = `${groupId}-error`
  const hintId = `${groupId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const operator = TRANSACTION_OPERATORS.find(
          (value) => value === field.value
        )

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              id={labelId}
              required={required}
              className={LUX_FIELD.labelClassName}
              requiredClassName="text-lux-gold"
            >
              {label}
            </FieldLabel>

            <RadioGroup
              id={groupId}
              name={field.name}
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              aria-labelledby={labelId}
              aria-required={required || undefined}
              aria-invalid={!!message}
              aria-describedby={
                [operator ? hintId : null, message ? errorId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              className="grid h-[52px] grid-cols-2 gap-1 rounded-[14px] border border-lux-cream/12 p-1"
            >
              {TRANSACTION_OPERATORS.map((value) => {
                const tone = OPERATOR_TONES[value]
                return (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-transparent text-[13.5px] font-medium text-lux-muted transition-colors has-[:focus-visible]:shadow-lux-focus",
                      "has-[[data-checked]]:font-bold",
                      value === "increase"
                        ? "has-[[data-checked]]:border-emerald-400/50 has-[[data-checked]]:bg-emerald-400/14 has-[[data-checked]]:text-emerald-400"
                        : "has-[[data-checked]]:border-lux-alert-soft/50 has-[[data-checked]]:bg-lux-alert-soft/14 has-[[data-checked]]:text-lux-alert-soft"
                    )}
                  >
                    {/* Le vrai bouton radio (focus, flèches, lecteur d'écran) ; la carte le dessine. */}
                    <RadioGroupItem
                      value={value}
                      className="absolute size-px opacity-0"
                    />
                    <tone.icon aria-hidden="true" className="size-[17px]" />
                    {MARGIN.operator[value]}
                  </label>
                )
              })}
            </RadioGroup>

            {operator ? (
              <p id={hintId} className="text-[11.5px] text-lux-muted">
                {operator === "increase"
                  ? MARGIN.form.increaseHint
                  : MARGIN.form.decreaseHint}
              </p>
            ) : null}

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
