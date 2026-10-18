"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"
import { NumberInput, type NumberInputProps } from "./number-input"

export type NumberFieldProps<TValues extends FieldValues> = Omit<
  NumberInputProps,
  | "value"
  | "onValueChange"
  | "onBlur"
  | "id"
  | "name"
  | "invalid"
  | "aria-label"
  | "aria-describedby"
  | "aria-required"
> & {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Un astérisque suit le libellé et `aria-required` le dit au champ ; la validation reste celle du
  // schéma.
  required?: boolean
  // Une ligne d'aide sous le champ, reliée au champ.
  hint?: string
  // Les champs à revalider quand celui-ci change : une règle qui les lie (X et Y vont ensemble), dont
  // l'erreur s'affiche sous l'autre champ, s'efface dès que la saisie la corrige.
  deps?: FieldPath<TValues>[]
  // Désactivé, le champ ne montre pas d'erreur (il ne compte plus) et affiche `disabledValue` à la
  // place de sa valeur, si elle est donnée (un prix « non concerné » s'affiche 0). La valeur du
  // formulaire, elle, ne change pas : elle revient en réactivant le champ.
  disabled?: boolean
  disabledValue?: number | null
  labelClassName?: string
  requiredClassName?: string
  hintClassName?: string
  errorClassName?: string
}

// `NumberInput` branché sur React Hook Form, comme `InputField` pour le texte : libellé, champ,
// aide et erreur. La valeur du formulaire est un `number | null` (vide : `null`), jamais du texte.
// Les autres props (`min`, `max`, `step`, `format`, `prefix`, `suffix`, `steppers`, classes) passent
// au champ.
//
//   <NumberField control={form.control} name="x" label="Coordonnée X" prefix="X" steppers />
export function NumberField<TValues extends FieldValues>({
  control,
  name,
  label,
  id,
  required,
  hint,
  deps,
  disabled,
  disabledValue,
  labelClassName,
  requiredClassName,
  hintClassName,
  errorClassName,
  ...inputProps
}: NumberFieldProps<TValues>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      rules={deps ? { deps } : undefined}
      render={({ field, fieldState }) => {
        const message = disabled ? undefined : fieldState.error?.message
        const shown =
          disabled && disabledValue !== undefined
            ? disabledValue
            : (field.value ?? null)

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={inputId}
              required={required}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <NumberInput
              {...inputProps}
              id={inputId}
              name={field.name}
              value={shown}
              disabled={disabled}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              invalid={!!message}
              aria-required={required}
              aria-describedby={
                [hint ? hintId : null, message ? errorId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            />

            {hint ? (
              <p
                id={hintId}
                className={cn("text-xs text-muted-foreground", hintClassName)}
              >
                {hint}
              </p>
            ) : null}

            <FieldError
              id={errorId}
              message={message}
              className={errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
