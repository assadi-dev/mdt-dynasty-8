"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export type SwitchFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Une ligne d'explication sous le libellé.
  hint?: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  disabled?: boolean
  // La taille de l'interrupteur : `lg` est celui de la maquette du back-office (44 × 26).
  size?: "sm" | "default" | "lg"
  // Classes de la carte entière (cadre, fond) : le composant reste neutre.
  className?: string
  labelClassName?: string
  hintClassName?: string
}

// Interrupteur oui / non branché sur React Hook Form : une carte cliquable (libellé et
// explication à gauche, interrupteur à droite). La valeur du champ est un booléen, `false` tant
// qu'elle n'est pas posée.
//
//   <SwitchField control={form.control} name="isAvailable" label="Bien disponible"
//     hint="Visible dans le catalogue public dès sa publication." />
export function SwitchField<TValues extends FieldValues>({
  control,
  name,
  label,
  hint,
  id,
  disabled,
  size,
  className,
  labelClassName,
  hintClassName,
}: SwitchFieldProps<TValues>) {
  const generatedId = useId()
  const switchId = id ?? generatedId
  const hintId = `${switchId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <label
          htmlFor={switchId}
          className={cn(
            "flex cursor-pointer items-start justify-between gap-4 rounded-md border p-3.5",
            disabled && "cursor-not-allowed opacity-50",
            className
          )}
        >
          <span className="flex flex-col gap-1">
            <span className={cn("text-sm font-medium", labelClassName)}>
              {label}
            </span>
            {hint ? (
              <span id={hintId} className={cn("text-xs", hintClassName)}>
                {hint}
              </span>
            ) : null}
          </span>
          <Switch
            id={switchId}
            name={field.name}
            aria-label={label}
            aria-describedby={hint ? hintId : undefined}
            disabled={disabled}
            size={size}
            checked={field.value ?? false}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
          />
        </label>
      )}
    />
  )
}
