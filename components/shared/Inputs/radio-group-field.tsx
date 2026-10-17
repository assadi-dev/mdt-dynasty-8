"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"

export type RadioOption = { value: string; label: string }

export type RadioGroupFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: RadioOption[]
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  labelClassName?: string
  errorClassName?: string
  // Classes de chaque choix (cadre) ; l'état coché se cible avec `has-[[data-checked]]:`.
  optionClassName?: string
}

// Choix unique parmi quelques options, branché sur React Hook Form : libellé de groupe, une
// carte cliquable par option (point à gauche), message d'erreur animé. Clavier : flèches pour
// changer de choix. La valeur du champ est celle de l'option cochée, `null` / `undefined` /
// `""` tant qu'aucune ne l'est (une fois cochée, une option ne se décoche pas).
//
//   <RadioGroupField control={form.control} name="gender" label="Genre"
//     options={[{ value: "male", label: "Homme" }, { value: "female", label: "Femme" }]} />
//
// Pensé pour 2 à 4 options (colonnes égales) ; au-delà, préférer une liste déroulante.
export function RadioGroupField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  labelClassName,
  errorClassName,
  optionClassName,
}: RadioGroupFieldProps<TValues>) {
  const generatedId = useId()
  const groupId = id ?? generatedId
  const labelId = `${groupId}-label`
  const errorId = `${groupId}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <span
              id={labelId}
              className={cn("text-sm leading-none font-medium", labelClassName)}
            >
              {label}
            </span>

            <RadioGroup
              id={groupId}
              name={field.name}
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              aria-labelledby={labelId}
              aria-invalid={!!message}
              aria-describedby={message ? errorId : undefined}
              className="grid grid-cols-2 gap-3"
              style={{
                gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
              }}
            >
              {options.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3.5 text-sm transition-colors",
                    optionClassName
                  )}
                >
                  <RadioGroupItem value={option.value} />
                  {option.label}
                </label>
              ))}
            </RadioGroup>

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
